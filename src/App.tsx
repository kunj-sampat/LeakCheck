import { Lock } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CleanState } from "@/components/CleanState";
import { DropZone } from "@/components/DropZone";
import { ErrorState } from "@/components/ErrorState";
import { PrivacyPolicyDialog } from "@/components/PrivacyPolicyDialog";
import { ResultsView } from "@/components/ResultsView";
import { ScanningState } from "@/components/ScanningState";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  collectFromDataTransfer,
  collectFromFileList,
} from "@/scanner/fileCollector";
import type {
  Finding,
  ScanProgress,
  ScanStats,
  ScannableFile,
  SkippedBreakdown,
  WorkerRequest,
  WorkerResponse,
} from "@/scanner/types";

type AppViewState =
  | { status: "idle" }
  | {
      status: "scanning";
      projectName: string;
      progress: ScanProgress;
      recentFiles: string[];
    }
  | {
      status: "results";
      projectName: string;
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

export function App() {
  const [view, setView] = useState<AppViewState>({ status: "idle" });
  const [fixedIds, setFixedIds] = useState<Set<string>>(() => new Set());
  const workerRef = useRef<Worker | null>(null);
  const lastScanRef = useRef<{
    projectName: string;
    files: ScannableFile[];
    initialSkipped: SkippedBreakdown;
  } | null>(null);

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
      includeLargeFiles = false,
    ) => {
      if (files.length === 0 && initialSkipped.total === 0) {
        setView({
          status: "error",
          message:
            "That folder appears to be empty. Pick a project folder that contains source files.",
        });
        return;
      }

      lastScanRef.current = { projectName, files, initialSkipped };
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
        includeLargeFiles,
      };

      worker.postMessage(request);
    },
    [terminateWorker],
  );

  const handleDropDataTransfer = useCallback(
    async (dataTransfer: DataTransfer) => {
      try {
        const result = await collectFromDataTransfer(dataTransfer);
        startWorkerScan(result.projectName, result.files, result.skipped);
      } catch {
        setView({
          status: "error",
          message:
            "Could not read the dropped folder. Try clicking 'Choose folder' instead.",
        });
      }
    },
    [startWorkerScan],
  );

  const handleSelectFolderFiles = useCallback(
    (fileList: FileList) => {
      try {
        const result = collectFromFileList(fileList);
        startWorkerScan(result.projectName, result.files, result.skipped);
      } catch {
        setView({
          status: "error",
          message: "Could not read files from the selected folder.",
        });
      }
    },
    [startWorkerScan],
  );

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
    setView({ status: "idle" });
  }, [terminateWorker]);

  const handleRescanWithLargeFiles = useCallback(() => {
    const previous = lastScanRef.current;
    if (!previous) return;
    startWorkerScan(
      previous.projectName,
      previous.files,
      previous.initialSkipped,
      true,
    );
  }, [startWorkerScan]);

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

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={200}>
        <div className="min-h-screen flex flex-col bg-[#0E1A2B] text-[#EEF4FA]">
          {/* Quiet, minimal top bar */}
          <header className="border-b border-[#1D314B]">
            <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4 sm:px-6">
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-2.5 rounded-md text-left cursor-pointer"
              >
                <img
                  src="/leakcheck-logo.svg"
                  alt="LeakCheck logo"
                  className="h-7 w-7 rounded-md"
                />
                <span className="font-display text-lg font-semibold tracking-tight text-[#EEF4FA]">
                  LeakCheck
                </span>
              </button>

              <span className="inline-flex items-center gap-1.5 text-xs text-[#A6BAD0]">
                <Lock className="h-3.5 w-3.5 text-[#3DDC97]" aria-hidden="true" />
                Runs locally in your browser
              </span>
            </div>
          </header>

          {/* Main tool workspace with smooth transitions between states */}
          <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 sm:px-6 pt-10 sm:pt-14 pb-12">
            <AnimatePresence mode="wait" initial={false}>
              {view.status === "idle" && (
                <motion.section
                  key="state-idle"
                  aria-label="Secret scanner"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="space-y-6"
                >
                  <div className="max-w-2xl space-y-2.5">
                    <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-[#EEF4FA]">
                      Check your project for passwords and API keys before pushing to GitHub.
                    </h1>
                    <p className="text-base text-[#A6BAD0]">
                      All scanning happens in a local Web Worker—file contents are never uploaded,
                      logged, or stored.
                    </p>
                  </div>

                  <DropZone
                    onDropDataTransfer={handleDropDataTransfer}
                    onSelectFolderFiles={handleSelectFolderFiles}
                  />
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
                  <ResultsView
                    projectName={view.projectName}
                    findings={view.findings}
                    stats={view.stats}
                    fixedIds={fixedIds}
                    onToggleFixed={handleToggleFixed}
                    onRescanWithLargeFiles={handleRescanWithLargeFiles}
                    onReset={handleReset}
                  />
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
                    onRescanWithLargeFiles={handleRescanWithLargeFiles}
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
          </main>

          {/* Centered footer */}
          <footer className="border-t border-[#1D314B]">
            <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center gap-2 px-4 sm:px-6 py-6 text-center text-xs text-[#7B95B0]">
              <p>
                No scanner catches everything—always double-check{" "}
                <code className="font-mono text-[#A6BAD0]">.env</code> and{" "}
                <code className="font-mono text-[#A6BAD0]">.gitignore</code> before{" "}
                <code className="font-mono text-[#A6BAD0]">git push</code>.
              </p>
              <p className="text-[#A6BAD0]">
                Built with{" "}
                <span aria-hidden="true" className="text-[#FF6B6B]">
                  ♥
                </span>
                <span className="sr-only">love</span> &amp; lots of coffee by{" "}
                <a
                  href="https://kunj-dev.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#EEF4FA] underline decoration-[#2B4463] underline-offset-4 transition-colors duration-150 hover:text-[#3DDC97] hover:decoration-[#3DDC97]"
                >
                  Kunj Sampat
                </a>
                <span aria-hidden="true" className="mx-2 text-[#456182]">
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
