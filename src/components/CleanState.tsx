import { Info, RefreshCw, RotateCcw, ShieldCheck } from "lucide-react";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatSkippedSummary } from "@/scanner/filters";
import type { ScanStats } from "@/scanner/types";

interface CleanStateProps {
  projectName: string;
  stats: ScanStats;
  onRescan: () => void;
  onReset: () => void;
}

export function CleanState({
  projectName,
  stats,
  onRescan,
  onReset,
}: CleanStateProps) {
  return (
    <Card className="border-[var(--lc-safe)]/45">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 border-b border-[var(--lc-border)]">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--lc-safe)]/40 bg-[var(--lc-safe)]/12">
            <ShieldCheck className="h-5 w-5 text-[var(--lc-safe)]" aria-hidden="true" />
          </div>
          <div>
            <CardTitle className="text-xl sm:text-2xl">
              {stats.filesScanned === 0
                ? "No scannable text files found"
                : "No common secrets detected"}
            </CardTitle>
            <p className="mt-1.5 text-sm text-[var(--lc-muted)]">
              {stats.filesScanned === 0 ? (
                <>
                  Every item in{" "}
                  <code className="font-mono text-xs text-[var(--lc-ink)]">{projectName}</code>{" "}
                  was skipped ({stats.skipped.total}: {formatSkippedSummary(stats.skipped)}).
                </>
              ) : (
                <>
                  Scanned{" "}
                  <strong className="text-[var(--lc-ink)]">
                    <AnimatedNumber value={stats.filesScanned} />
                  </strong>{" "}
                  {stats.filesScanned === 1 ? "file" : "files"} in{" "}
                  <code className="font-mono text-xs text-[var(--lc-ink)]">{projectName}</code>{" "}
                  in {stats.durationMs} ms · Skipped{" "}
                  <strong className="text-[var(--lc-ink)]">
                    <AnimatedNumber value={stats.skipped.total} />
                  </strong>{" "}
                  ({formatSkippedSummary(stats.skipped)}).
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onRescan}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Rescan
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={onReset}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            New scan
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <Alert variant="default" className="bg-[var(--lc-surface-inset)]">
          <Info className="h-4 w-4 text-[var(--lc-warning)]" aria-hidden="true" />
          <AlertTitle>No scanner catches everything</AlertTitle>
          <AlertDescription>
            LeakCheck looks for well-known key formats and high-entropy assignments. Custom tokens,
            encoded credentials, or files inside skipped directories won&apos;t appear here—always
            double-check that{" "}
            <code className="font-mono text-xs text-[var(--lc-ink)]">.env</code> is listed in{" "}
            <code className="font-mono text-xs text-[var(--lc-ink)]">.gitignore</code> before running{" "}
            <code className="font-mono text-xs text-[var(--lc-ink)]">git push</code>.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
