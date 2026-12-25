import { FileCode2, Loader2, X } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { ScanProgress } from "@/scanner/types";

interface ScanningStateProps {
  projectName: string;
  progress: ScanProgress;
  recentFiles: string[];
  onCancel: () => void;
}

export function ScanningState({
  projectName,
  progress,
  recentFiles,
  onCancel,
}: ScanningStateProps) {
  const percent =
    progress.totalToScan > 0
      ? Math.min(100, Math.round((progress.filesScanned / progress.totalToScan) * 100))
      : 0;

  const visibleFiles =
    recentFiles.length > 0
      ? recentFiles
      : [progress.currentFile].filter(Boolean);

  return (
    <Card aria-live="polite">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 border-b border-[var(--lc-border)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Loader2
              className="h-4 w-4 animate-spin text-[var(--lc-safe)]"
              aria-hidden="true"
            />
            <CardTitle>Scanning {projectName}</CardTitle>
          </div>
          <CardDescription>
            Reading files locally in your browser Web Worker.
          </CardDescription>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Cancel
        </Button>
      </CardHeader>

      <CardContent className="pt-5 space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono tabular-nums text-[var(--lc-ink)]">
              {progress.filesScanned} / {progress.totalToScan} files ({percent}%)
            </span>
            <span className="font-mono tabular-nums text-[var(--lc-subtle)]">
              {progress.skipped.total} skipped
            </span>
          </div>

          <Progress value={percent} aria-label="Scan progress" />
        </div>

        <div className="relative overflow-hidden rounded-lg border border-[var(--lc-border)] bg-[var(--lc-surface-inset)] p-3">
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-8 border-t border-[var(--lc-safe)]/80 bg-gradient-to-b from-[var(--lc-safe)]/15 to-transparent"
            animate={{ y: [0, 118, 0] }}
            transition={{
              duration: 1.45,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
          />

          <ul className="min-h-[128px] space-y-1 font-mono text-xs">
            {visibleFiles.map((filePath, idx) => {
              const isCurrent = idx === visibleFiles.length - 1;
              return (
                <motion.li
                  key={`${filePath}-${idx}`}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className={`flex items-center gap-2 rounded px-2.5 py-1.5 ${
                    isCurrent
                      ? "bg-[var(--lc-surface)] text-[var(--lc-ink)]"
                      : "text-[var(--lc-subtle)]"
                  }`}
                >
                  <FileCode2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isCurrent ? "text-[var(--lc-safe)]" : "text-[var(--lc-subtle)]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{filePath}</span>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
