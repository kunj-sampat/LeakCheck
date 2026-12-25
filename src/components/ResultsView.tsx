import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { FindingCard } from "@/components/FindingCard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  buildJsonReport,
  buildMarkdownReport,
  buildPdfReportBytes,
  downloadReport,
} from "@/scanner/exportReport";
import { formatSkippedSummary } from "@/scanner/filters";
import type { Finding, ScanStats } from "@/scanner/types";

interface ResultsViewProps {
  projectName: string;
  isSample: boolean;
  findings: Finding[];
  stats: ScanStats;
  fixedIds: Set<string>;
  onToggleFixed: (id: string) => void;
  onRescan: () => void;
  onReset: () => void;
}

type FilterMode = "all" | "critical" | "high" | "medium" | "fixed";
type GroupMode = "flat" | "file" | "rule";

export function ResultsView({
  projectName,
  isSample,
  findings,
  stats,
  fixedIds,
  onToggleFixed,
  onRescan,
  onReset,
}: ResultsViewProps) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [groupBy, setGroupBy] = useState<GroupMode>("flat");

  const counts = useMemo(() => {
    let fixed = 0;
    let critical = 0;
    let high = 0;
    let medium = 0;
    for (const f of findings) {
      if (fixedIds.has(f.id)) fixed++;
      if (f.severity === "critical") critical++;
      else if (f.severity === "high") high++;
      else medium++;
    }
    return {
      fixed,
      remaining: findings.length - fixed,
      critical,
      high,
      medium,
    };
  }, [findings, fixedIds]);

  const allFixed = counts.remaining === 0;

  const filteredFindings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return findings.filter((f) => {
      if (filter === "fixed" && !fixedIds.has(f.id)) return false;
      if (filter === "critical" && f.severity !== "critical") return false;
      if (filter === "high" && f.severity !== "high") return false;
      if (filter === "medium" && f.severity !== "medium") return false;
      if (!query) return true;
      return (
        f.filePath.toLowerCase().includes(query) ||
        f.ruleName.toLowerCase().includes(query) ||
        f.maskedValue.toLowerCase().includes(query)
      );
    });
  }, [findings, fixedIds, filter, searchQuery]);

  const groupedFindings = useMemo(() => {
    if (groupBy === "flat") {
      return [{ label: "", items: filteredFindings }];
    }
    const groups = new Map<string, Finding[]>();
    for (const item of filteredFindings) {
      const key = groupBy === "file" ? item.filePath : item.ruleName;
      const existing = groups.get(key);
      if (existing) existing.push(item);
      else groups.set(key, [item]);
    }
    return Array.from(groups.entries()).map(([label, items]) => ({
      label,
      items,
    }));
  }, [filteredFindings, groupBy]);

  const tabItems: Array<{ value: FilterMode; label: string }> = [
    { value: "all", label: `All (${findings.length})` },
    { value: "critical", label: `Critical (${counts.critical})` },
    { value: "high", label: `High (${counts.high})` },
    { value: "medium", label: `Medium (${counts.medium})` },
    { value: "fixed", label: `Fixed (${counts.fixed})` },
  ];

  const safeSlug = projectName.replace(/[^a-zA-Z0-9_-]+/g, "-").toLowerCase();
  const payload = { projectName, findings, stats, fixedIds };

  const handleExportJson = () => {
    downloadReport(
      `${safeSlug}-leakcheck.json`,
      buildJsonReport(payload),
      "application/json",
    );
  };

  const handleExportMarkdown = () => {
    downloadReport(
      `${safeSlug}-leakcheck.md`,
      buildMarkdownReport(payload),
      "text/markdown",
    );
  };

  const handleExportPdf = () => {
    downloadReport(
      `${safeSlug}-leakcheck.pdf`,
      buildPdfReportBytes(payload),
      "application/pdf",
    );
  };

  return (
    <div className="space-y-5">
      {/* Summary Header Card */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {allFixed ? (
                <CheckCircle2 className="h-5 w-5 text-[var(--lc-safe)]" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-[var(--lc-leak)]" aria-hidden="true" />
              )}
              <CardTitle className="text-xl sm:text-2xl">
                {allFixed ? (
                  "All detected findings marked fixed"
                ) : (
                  <>
                    <AnimatedNumber value={counts.remaining} /> potential{" "}
                    {counts.remaining === 1 ? "leak" : "leaks"} found
                  </>
                )}
              </CardTitle>
              {isSample && <Badge variant="warning">Sample project (fake keys)</Badge>}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--lc-muted)]">
              <span>
                <code className="font-mono text-xs text-[var(--lc-ink)]">{projectName}</code>
              </span>
              <span aria-hidden="true" className="text-[var(--lc-subtle)]">·</span>
              <span className="tabular-nums">
                <strong className="font-semibold text-[var(--lc-ink)]">
                  <AnimatedNumber value={stats.filesScanned} />
                </strong>{" "}
                scanned
              </span>
              <span aria-hidden="true" className="text-[var(--lc-subtle)]">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <strong className="font-semibold text-[var(--lc-ink)]">
                  <AnimatedNumber value={stats.skipped.total} />
                </strong>{" "}
                skipped
                <span className="text-xs text-[var(--lc-subtle)]">
                  ({formatSkippedSummary(stats.skipped)})
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label="Skipped files breakdown"
                      className="rounded text-[var(--lc-subtle)] hover:text-[var(--lc-ink)] cursor-pointer"
                    >
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Skipped: {formatSkippedSummary(stats.skipped)}
                  </TooltipContent>
                </Tooltip>
              </span>
              <span aria-hidden="true" className="text-[var(--lc-subtle)]">·</span>
              <span className="font-mono text-xs tabular-nums text-[var(--lc-subtle)]">
                {stats.durationMs} ms
              </span>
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

        <Separator />

        {/* Filter, Search, Grouping & Masked Export Controls */}
        <CardContent className="pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={filter}
              onValueChange={(value) => setFilter(value as FilterMode)}
            >
              <TabsList aria-label="Filter findings by severity or status" className="flex-wrap">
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

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs text-[var(--lc-subtle)]">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export masked:
              </span>
              <Button type="button" variant="outline" size="sm" onClick={handleExportJson}>
                JSON
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleExportMarkdown}>
                Markdown
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleExportPdf}>
                PDF
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lc-subtle)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search findings by file, rule, or masked value"
                placeholder="Search file path, rule, or masked snippet..."
                className="h-8 w-full rounded-md border border-[var(--lc-border)] bg-[var(--lc-surface-inset)] pl-8 pr-3 text-xs text-[var(--lc-ink)] placeholder:text-[var(--lc-subtle)]"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[var(--lc-subtle)]">Group:</span>
              {(["flat", "file", "rule"] as const).map((mode) => (
                <Button
                  key={mode}
                  type="button"
                  size="sm"
                  variant={groupBy === mode ? "secondary" : "ghost"}
                  onClick={() => setGroupBy(mode)}
                  className="h-7 px-2.5 capitalize"
                >
                  {mode === "flat" ? "None" : mode}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mandatory GitHub History Warning */}
      <Alert variant="warning">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        <AlertTitle className="text-[var(--lc-warning)]">
          Already pushed to GitHub? Replace the key — don&apos;t just delete it.
        </AlertTitle>
        <AlertDescription>
          Git preserves old commits in repository history, and automated bots scan public commits
          within seconds. If a key or password was ever pushed, revoke and regenerate it at its
          provider even after removing it from your code.
        </AlertDescription>
      </Alert>

      {/* Findings List */}
      <AnimatePresence mode="popLayout">
        {filteredFindings.length > 0 ? (
          <div className="space-y-5">
            {groupedFindings.map((group) => (
              <div key={group.label || "all"} className="space-y-3">
                {group.label && (
                  <div className="flex items-center justify-between border-b border-[var(--lc-border)] pb-1.5 text-xs">
                    <span className="font-mono font-medium text-[var(--lc-ink)]">
                      {group.label}
                    </span>
                    <span className="text-[var(--lc-subtle)]">
                      {group.items.length} {group.items.length === 1 ? "finding" : "findings"}
                    </span>
                  </div>
                )}

                <div className="space-y-3">
                  {group.items.map((finding, index) => (
                    <FindingCard
                      key={finding.id}
                      finding={finding}
                      index={index}
                      isFixed={fixedIds.has(finding.id)}
                      onToggleFixed={onToggleFixed}
                    />
                  ))}
                </div>
              </div>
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
            <Card className="p-6 text-center text-sm text-[var(--lc-muted)]">
              No findings match your current filter or search query.
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
