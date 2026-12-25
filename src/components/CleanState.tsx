import { Info, RotateCcw, ShieldCheck } from "lucide-react";
import { LargeFilesBanner } from "@/components/LargeFilesBanner";
import { formatSkippedSummary } from "@/components/ResultsView";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ScanStats } from "@/scanner/types";

interface CleanStateProps {
  projectName: string;
  stats: ScanStats;
  onRescanWithLargeFiles: () => void;
  onReset: () => void;
}

export function CleanState({
  projectName,
  stats,
  onRescanWithLargeFiles,
  onReset,
}: CleanStateProps) {
  return (
    <Card className="border-[#3DDC97]/40">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 border-b border-[#223752]">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#3DDC97]/35 bg-[#3DDC97]/12">
            <ShieldCheck className="h-5 w-5 text-[#3DDC97]" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-xl sm:text-2xl">
              {stats.filesScanned === 0
                ? "No scannable text files found"
                : "No common secrets detected"}
            </CardTitle>
            <p className="mt-1.5 text-sm text-[#A6BAD0]">
              {stats.filesScanned === 0 ? (
                <>
                  Every item in{" "}
                  <code className="font-mono text-xs text-[#EEF4FA]">{projectName}</code>{" "}
                  was skipped ({stats.skipped.total}: {formatSkippedSummary(stats.skipped)}).
                </>
              ) : (
                <>
                  Scanned <strong className="text-[#EEF4FA]">{stats.filesScanned}</strong>{" "}
                  {stats.filesScanned === 1 ? "file" : "files"} in{" "}
                  <code className="font-mono text-xs text-[#EEF4FA]">{projectName}</code>{" "}
                  in {stats.durationMs} ms · Skipped{" "}
                  <strong className="text-[#EEF4FA]">{stats.skipped.total}</strong>{" "}
                  ({formatSkippedSummary(stats.skipped)}).
                </>
              )}
            </p>
          </div>
        </div>

        <Button type="button" variant="secondary" onClick={onReset}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Scan another folder
        </Button>
      </CardHeader>

      <CardContent className="pt-5 space-y-4">
        <LargeFilesBanner
          skippedLargeFiles={stats.skippedLargeFiles}
          onRescanWithLargeFiles={onRescanWithLargeFiles}
        />

        <Alert variant="default" className="bg-[#0E1A2B]/75">
          <Info className="h-4 w-4 text-[#FFC857]" aria-hidden="true" />
          <AlertTitle>No scanner catches everything</AlertTitle>
          <AlertDescription>
            LeakCheck looks for well-known key formats and common password assignments. Custom
            secret formats, encoded credentials, or files inside skipped folders won&apos;t appear
            here—always double-check that{" "}
            <code className="font-mono text-xs text-[#EEF4FA]">.env</code> is listed in{" "}
            <code className="font-mono text-xs text-[#EEF4FA]">.gitignore</code> before running{" "}
            <code className="font-mono text-xs text-[#EEF4FA]">git push</code>.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
