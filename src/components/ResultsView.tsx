import {
  AlertTriangle,
  CheckCircle2,
  Info,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { FindingCard } from "@/components/FindingCard";
import { LargeFilesBanner } from "@/components/LargeFilesBanner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Finding, ScanStats, SkippedBreakdown } from "@/scanner/types";

interface ResultsViewProps {
  projectName: string;
  findings: Finding[];
  stats: ScanStats;
  fixedIds: Set<string>;
  onToggleFixed: (id: string) => void;
  onRescanWithLargeFiles: () => void;
  onReset: () => void;
}

type FilterMode = "all" | "unfixed" | "fixed";

export function formatSkippedSummary(skipped: SkippedBreakdown): string {
  const parts: string[] = [];
  if (skipped.ignoredDir > 0) parts.push(`${skipped.ignoredDir} ignored folder/file`);
  if (skipped.gitignoredEnv > 0) parts.push(`${skipped.gitignoredEnv} gitignored .env`);
  if (skipped.binary > 0) parts.push(`${skipped.binary} binary`);
  if (skipped.tooLarge > 0) parts.push(`${skipped.tooLarge} > 1 MB`);
  if (skipped.unreadable > 0) parts.push(`${skipped.unreadable} unreadable`);
  return parts.length > 0 ? parts.join(", ") : "none";
}

export function ResultsView({
  projectName,
  findings,
  stats,
  fixedIds,
  onToggleFixed,
  onRescanWithLargeFiles,
  onReset,
}: ResultsViewProps) {
  const [filter, setFilter] = useState<FilterMode>("all");

  const fixedCount = useMemo(
    () => findings.filter((f) => fixedIds.has(f.id)).length,
    [findings, fixedIds],
  );
  const remainingCount = findings.length - fixedCount;
  const allFixed = remainingCount === 0;

  const filteredFindings = useMemo(() => {
    if (filter === "unfixed") return findings.filter((f) => !fixedIds.has(f.id));
    if (filter === "fixed") return findings.filter((f) => fixedIds.has(f.id));
    return findings;
  }, [findings, fixedIds, filter]);

  const tabItems: Array<{ value: FilterMode; label: string }> = [
    { value: "all", label: `All (${findings.length})` },
    { value: "unfixed", label: `Needs fixing (${remainingCount})` },
    { value: "fixed", label: `Marked fixed (${fixedCount})` },
  ];

  return (
    <div className="space-y-5">
      {/* Clean Summary Card */}
      <Card className="border-[#223752]">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {allFixed ? (
                <CheckCircle2 className="h-5 w-5 text-[#3DDC97]" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-[#FF6B6B]" aria-hidden="true" />
              )}
              <CardTitle className="text-xl sm:text-2xl">
                {allFixed
                  ? "All detected findings marked fixed"
                  : `${remainingCount} potential ${remainingCount === 1 ? "leak" : "leaks"} found`}
              </CardTitle>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#A6BAD0]">
              <span>
                <code className="font-mono text-xs text-[#EEF4FA]">{projectName}</code>
              </span>
              <span aria-hidden="true" className="text-[#456182]">·</span>
              <span className="tabular-nums">
                <strong className="font-semibold text-[#EEF4FA]">{stats.filesScanned}</strong> scanned
              </span>
              <span aria-hidden="true" className="text-[#456182]">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <strong className="font-semibold text-[#EEF4FA]">{stats.skipped.total}</strong> skipped
                <span className="text-xs text-[#7B95B0]">
                  ({formatSkippedSummary(stats.skipped)})
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label="Skipped files info"
                      className="rounded text-[#7B95B0] hover:text-[#EEF4FA] cursor-pointer"
                    >
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Skipped: {formatSkippedSummary(stats.skipped)}
                  </TooltipContent>
                </Tooltip>
              </span>
              <span aria-hidden="true" className="text-[#456182]">·</span>
              <span className="font-mono text-xs tabular-nums text-[#7B95B0]">
                {stats.durationMs} ms
              </span>
            </div>
          </div>

          <Button type="button" variant="secondary" onClick={onReset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Scan another folder
          </Button>
        </CardHeader>

        <Separator />

        <CardContent className="pt-4 flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={filter}
            onValueChange={(value) => setFilter(value as FilterMode)}
          >
            <TabsList aria-label="Filter findings">
              {tabItems.map((tab) => {
                const isActive = filter === tab.value;
                return (
                  <TabsTrigger key={tab.value} value={tab.value}>
                    {isActive && (
                      <motion.span
                        layoutId="results-tab-indicator"
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="absolute inset-0 rounded-md bg-[#3DDC97]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>

          <span className="text-xs text-[#7B95B0]">
            Click &ldquo;How to fix&rdquo; for plain-English steps
          </span>
        </CardContent>
      </Card>

      {/* Mandatory GitHub History Warning */}
      <Alert variant="warning">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        <AlertTitle className="text-[#FFC857]">
          Already pushed to GitHub? Replace the key — don&apos;t just delete it.
        </AlertTitle>
        <AlertDescription>
          Git preserves old commits in repository history, and automated bots scan public commits
          within seconds. If a key or password was ever pushed, revoke and regenerate it at its
          provider (AWS, GitHub, Google, or your database) even after removing it from your code.
        </AlertDescription>
      </Alert>

      {/* Large files notice if any > 1 MB files were skipped */}
      <LargeFilesBanner
        skippedLargeFiles={stats.skippedLargeFiles}
        onRescanWithLargeFiles={onRescanWithLargeFiles}
      />

      {/* Findings List */}
      <AnimatePresence mode="popLayout">
        {filteredFindings.length > 0 ? (
          <div className="space-y-3">
            {filteredFindings.map((finding, index) => (
              <FindingCard
                key={finding.id}
                finding={finding}
                index={index}
                isFixed={fixedIds.has(finding.id)}
                onToggleFixed={onToggleFixed}
              />
            ))}
          </div>
        ) : (
          <motion.div
            key="empty-filter"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Card className="p-6 text-center text-sm text-[#A6BAD0]">
              No findings match the current filter.
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
