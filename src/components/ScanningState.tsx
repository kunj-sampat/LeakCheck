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
    <Card aria-live="polite" className="border-[#223752]">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 border-b border-[#223752]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Loader2
              className="h-4 w-4 animate-spin text-[#3DDC97]"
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
            <span className="font-mono tabular-nums text-[#EEF4FA]">
              {progress.filesScanned} / {progress.totalToScan} files ({percent}%)
            </span>
            <span className="font-mono tabular-nums text-[#7B95B0]">
              {progress.skipped.total} skipped
            </span>
          </div>

          <Progress value={percent} aria-label="Scan progress" />
        </div>

        {/* File viewport with smooth sweeping scan line */}
        <div className="relative overflow-hidden rounded-lg border border-[#223752] bg-[#0E1A2B]/85 p-3">
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-8 border-t border-[#3DDC97]/80 bg-gradient-to-b from-[#3DDC97]/16 to-transparent"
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
                      ? "bg-[#16263C] text-[#EEF4FA]"
                      : "text-[#7B95B0]"
                  }`}
                >
                  <FileCode2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isCurrent ? "text-[#3DDC97]" : "text-[#7B95B0]"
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
