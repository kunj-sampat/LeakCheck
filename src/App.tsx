import { ShieldCheck } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { CleanState } from "@/components/CleanState";
import { DropZone } from "@/components/DropZone";
import { ErrorState } from "@/components/ErrorState";
import { Navbar } from "@/components/Navbar";
import { NotFoundState } from "@/components/NotFoundState";
import { PrivacyPolicyDialog } from "@/components/PrivacyPolicyDialog";
import { ScanningState } from "@/components/ScanningState";
import { Card } from "@/components/ui/card";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  collectFromDataTransfer,
  collectFromFileList,
} from "@/scanner/fileCollector";
import { createEmptySkipped } from "@/scanner/filters";
import { getSampleProjectFiles } from "@/scanner/sampleProject";
import type {
  Finding,
  ScanProgress,
  ScanStats,
  ScannableFile,
  SkippedBreakdown,
  WorkerRequest,
  WorkerResponse,
} from "@/scanner/types";

const ResultsView = lazy(() =>
  import("@/components/ResultsView").then((m) => ({ default: m.ResultsView })),
);
const ProductSections = lazy(() =>
  import("@/components/ProductSections").then((m) => ({
    default: m.ProductSections,
  })),
);

type AppViewState =
  | { status: "idle" }
  | {
      status: "scanning";
      projectName: string;
      isSample: boolean;
      progress: ScanProgress;
      recentFiles: string[];
    }
  | {
      status: "results";
      projectName: string;
      isSample: boolean;
      findings: Finding[];
      stats: ScanStats;
    }
  | {
      status: "clean";
      projectName: string;
      stats: ScanStats;
    }
  | {
      status: "error";
      message: string;
    };

function isUnknownRoute(pathname: string): boolean {
  return pathname !== "/" && pathname !== "/index.html";
}

export function App() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [pathname, setPathname] = useState(() =>
    typeof window !== "undefined" ? window.location.pathname : "/",
  );
  const [view, setView] = useState<AppViewState>({ status: "idle" });
  const [fixedIds, setFixedIds] = useState<Set<string>>(() => new Set());
  const workerRef = useRef<Worker | null>(null);
  const lastScanRef = useRef<{
    projectName: string;
    files: ScannableFile[];
    initialSkipped: SkippedBreakdown;
    isSample: boolean;
  } | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      terminateWorker();
    };
  }, [terminateWorker]);

  const startWorkerScan = useCallback(
    (
      projectName: string,
      files: ScannableFile[],
      initialSkipped: SkippedBreakdown,
      isSample: boolean,
    ) => {
      if (files.length === 0 && initialSkipped.total === 0) {
        setView({
          status: "error",
          message:
            "That folder or archive appears to be empty. Pick a project containing source files.",
        });
        return;
      }

      lastScanRef.current = { projectName, files, initialSkipped, isSample };
      terminateWorker();
      setFixedIds(new Set());

      const worker = new Worker(
        new URL("./workers/scanner.worker.ts", import.meta.url),
        { type: "module" },
      );
      workerRef.current = worker;

      setView({
        status: "scanning",
        projectName,
        isSample,
        progress: {
          currentFile: files[0]?.path ?? "",
          filesScanned: 0,
          totalToScan: files.length,
          skipped: initialSkipped,
        },
        recentFiles: files[0]?.path ? [files[0].path] : [],
      });

      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data;
        if (msg.type === "progress") {
          setView((prev) => {
            if (prev.status !== "scanning") return prev;
            const current = msg.progress.currentFile;
            const nextRecent =
              current && prev.recentFiles[prev.recentFiles.length - 1] !== current
                ? [...prev.recentFiles.slice(-4), current]
                : prev.recentFiles;
            return {
              ...prev,
              progress: msg.progress,
              recentFiles: nextRecent,
            };
          });
          return;
        }

        if (msg.type === "complete") {
          terminateWorker();
          if (msg.stats.filesScanned === 0 && msg.stats.skipped.total === 0) {
            setView({
              status: "error",
              message: "No readable files were found in that folder.",
            });
            return;
          }

          if (msg.findings.length === 0) {
            setView({
              status: "clean",
              projectName,
              stats: msg.stats,
            });
            return;
          }

          setView({
            status: "results",
            projectName,
            isSample,
            findings: msg.findings,
            stats: msg.stats,
          });
          return;
        }

        if (msg.type === "error") {
          terminateWorker();
          setView({
            status: "error",
            message: msg.message,
          });
        }
      };

      worker.onerror = () => {
        terminateWorker();
        setView({
          status: "error",
          message:
            "The browser scanner worker stopped unexpectedly. Please try scanning again.",
        });
      };

      const request: WorkerRequest = {
        type: "start",
        files: files.map((item) => ({
          path: item.path,
          size: item.size,
          file: item.file,
          content: item.content,
        })),
        initialSkipped,
      };

      worker.postMessage(request);
    },
    [terminateWorker],
  );

  const handleDropDataTransfer = useCallback(
    async (dataTransfer: DataTransfer) => {
      try {
        const result = await collectFromDataTransfer(dataTransfer);
        startWorkerScan(result.projectName, result.files, result.skipped, false);
      } catch (error) {
        setView({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not read the dropped folder or archive. Try clicking 'Choose folder' instead.",
        });
      }
    },
    [startWorkerScan],
  );

  const handleSelectFiles = useCallback(
    async (fileList: FileList) => {
      try {
        const result = await collectFromFileList(fileList);
        startWorkerScan(result.projectName, result.files, result.skipped, false);
      } catch (error) {
        setView({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not read files from your selection.",
        });
      }
    },
    [startWorkerScan],
  );

  const handleScanPastedText = useCallback(
    (filename: string, content: string) => {
      const size = new TextEncoder().encode(content).byteLength;
      startWorkerScan(
        filename,
        [{ path: filename, content, size }],
        createEmptySkipped(),
        false,
      );
    },
    [startWorkerScan],
  );

  const handleTrySample = useCallback(() => {
    const sampleFiles = getSampleProjectFiles();
    startWorkerScan(
      "sample-app",
      sampleFiles,
      createEmptySkipped(),
      true,
    );
  }, [startWorkerScan]);

  const handleRescan = useCallback(() => {
    const last = lastScanRef.current;
    if (!last) return;
    startWorkerScan(last.projectName, last.files, last.initialSkipped, last.isSample);
  }, [startWorkerScan]);

  const handleCancel = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({ type: "cancel" } satisfies WorkerRequest);
    }
    terminateWorker();
    lastScanRef.current = null;
    setView({ status: "idle" });
  }, [terminateWorker]);

  const handleReset = useCallback(() => {
    terminateWorker();
    lastScanRef.current = null;
    setFixedIds(new Set());
    if (isUnknownRoute(pathname)) {
      window.history.pushState({}, "", "/");
      setPathname("/");
    }
    setView({ status: "idle" });
  }, [terminateWorker, pathname]);

  const handleToggleFixed = useCallback((id: string) => {
    setFixedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const showNotFound = isUnknownRoute(pathname);
  const showLandingSections = !showNotFound && view.status === "idle";

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={200}>
        <div className="min-h-screen flex flex-col bg-[var(--lc-bg)] text-[var(--lc-ink)] transition-colors duration-200">
          <Navbar
            theme={theme}
            onToggleTheme={() =>
              setTheme((prev) => (prev === "dark" ? "light" : "dark"))
            }
            onNavigateHome={handleReset}
            showSectionLinks={showLandingSections}
          />

          <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
            {showNotFound ? (
              <NotFoundState pathname={pathname} onGoHome={handleReset} />
            ) : (
              <>
                <AnimatePresence mode="wait" initial={false}>
                  {view.status === "idle" && (
                    <motion.section
                      id="scanner"
                      key="state-idle"
                      aria-label="Secret scanner"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="scroll-mt-20 space-y-6"
                    >
                      <div className="max-w-3xl space-y-3">
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          className="inline-flex items-center gap-2 rounded-full border border-[var(--lc-border)] bg-[var(--lc-surface)] px-3 py-1 text-xs font-medium text-[var(--lc-muted)]"
                        >
                          <ShieldCheck
                            className="h-3.5 w-3.5 text-[var(--lc-safe)]"
                            aria-hidden="true"
                          />
                          Pre-push security check for students &amp; developers
                        </motion.div>

                        <motion.h1
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22, delay: 0.04, ease: "easeOut" }}
                          className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-[var(--lc-ink)]"
                        >
                          Stop pushing passwords and API keys to GitHub.
                        </motion.h1>

                        <motion.p
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22, delay: 0.08, ease: "easeOut" }}
                          className="max-w-2xl text-base sm:text-lg text-[var(--lc-muted)]"
                        >
                          Scan folders, ZIP archives, or code snippets in milliseconds. Everything
                          runs locally inside an isolated Web Worker—nothing is uploaded, logged,
                          or stored.
                        </motion.p>
                      </div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: 0.12, ease: "easeOut" }}
                      >
                        <DropZone
                          onDropDataTransfer={handleDropDataTransfer}
                          onSelectFolderFiles={handleSelectFiles}
                          onSelectIndividualFiles={handleSelectFiles}
                          onScanPastedText={handleScanPastedText}
                          onTrySample={handleTrySample}
                        />
                      </motion.div>
                    </motion.section>
                  )}

                  {view.status === "scanning" && (
                    <motion.div
                      key="state-scanning"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                    >
                      <ScanningState
                        projectName={view.projectName}
                        progress={view.progress}
                        recentFiles={view.recentFiles}
                        onCancel={handleCancel}
                      />
                    </motion.div>
                  )}

                  {view.status === "results" && (
                    <motion.div
                      key="state-results"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: "easeOut" }}
                    >
                      <Suspense
                        fallback={
                          <Card className="p-6 text-sm text-[var(--lc-muted)]">
                            Loading scan results…
                          </Card>
                        }
                      >
                        <ResultsView
                          projectName={view.projectName}
                          isSample={view.isSample}
                          findings={view.findings}
                          stats={view.stats}
                          fixedIds={fixedIds}
                          onToggleFixed={handleToggleFixed}
                          onRescan={handleRescan}
                          onReset={handleReset}
                        />
                      </Suspense>
                    </motion.div>
                  )}

                  {view.status === "clean" && (
                    <motion.div
                      key="state-clean"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                    >
                      <CleanState
                        projectName={view.projectName}
                        stats={view.stats}
                        onRescan={handleRescan}
                        onReset={handleReset}
                      />
                    </motion.div>
                  )}

                  {view.status === "error" && (
                    <motion.div
                      key="state-error"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                    >
                      <ErrorState message={view.message} onReset={handleReset} />
                    </motion.div>
                  )}
                </AnimatePresence>

                {showLandingSections && (
                  <Suspense fallback={null}>
                    <ProductSections />
                  </Suspense>
                )}
              </>
            )}
          </main>

          {/* Centered footer */}
          <footer className="border-t border-[var(--lc-border)]">
            <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-center gap-2 px-4 sm:px-6 py-6 text-center text-xs text-[var(--lc-subtle)]">
              <p>
                No scanner catches everything—always double-check{" "}
                <code className="font-mono text-[var(--lc-muted)]">.env</code> and{" "}
                <code className="font-mono text-[var(--lc-muted)]">.gitignore</code> before{" "}
                <code className="font-mono text-[var(--lc-muted)]">git push</code>.
              </p>
              <p className="text-[var(--lc-muted)]">
                Built with{" "}
                <span aria-hidden="true" className="text-[var(--lc-leak)]">
                  ♥
                </span>
                <span className="sr-only">love</span> &amp; lots of coffee by{" "}
                <a
                  href="https://kunj-dev.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[var(--lc-ink)] underline decoration-[var(--lc-border)] underline-offset-4 transition-colors duration-150 hover:text-[var(--lc-safe)] hover:decoration-[var(--lc-safe)]"
                >
                  Kunj Sampat
                </a>
                <span aria-hidden="true" className="mx-2 text-[var(--lc-subtle)]">
                  ·
                </span>
                <PrivacyPolicyDialog />
              </p>
            </div>
          </footer>
        </div>
      </TooltipProvider>
    </MotionConfig>
  );
}

export default App;
