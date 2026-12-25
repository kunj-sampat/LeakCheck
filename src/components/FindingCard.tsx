import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileCode2,
  KeyRound,
  ShieldAlert,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { Finding } from "@/scanner/types";

interface FindingCardProps {
  finding: Finding;
  index: number;
  isFixed: boolean;
  onToggleFixed: (id: string) => void;
}

export function FindingCard({
  finding,
  index,
  isFixed,
  onToggleFixed,
}: FindingCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedCommand, setCopiedCommand] = useState(false);

  const severityLabel =
    finding.severity === "critical"
      ? "Critical"
      : finding.severity === "high"
        ? "High"
        : "Medium";

  const statusBadgeVariant = isFixed
    ? "safe"
    : finding.severity === "critical"
      ? "leak"
      : finding.severity === "high"
        ? "warning"
        : "neutral";

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(finding.copyFixCommand);
      setCopiedCommand(true);
      setTimeout(() => setCopiedCommand(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{
        duration: 0.2,
        delay: Math.min(index * 0.025, 0.16),
        ease: "easeOut",
      }}
      className={cn(
        "relative overflow-hidden rounded-xl border bg-[var(--lc-surface)] transition-colors duration-250",
        isFixed ? "border-[var(--lc-safe)]/45" : "border-[var(--lc-leak)]/40",
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0 left-0 w-[3px] transition-colors duration-250",
          isFixed ? "bg-[var(--lc-safe)]" : "bg-[var(--lc-leak)]",
        )}
      />

      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <div className="p-4 sm:p-5 pl-5 sm:pl-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={statusBadgeVariant}>
                  <AnimatePresence mode="wait" initial={false}>
                    {isFixed ? (
                      <motion.span
                        key="fixed-icon"
                        initial={{ opacity: 0, scale: 0.75 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.75 }}
                        transition={{ duration: 0.16 }}
                        className="inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Marked fixed
                      </motion.span>
                    ) : (
                      <motion.span
                        key="leak-icon"
                        initial={{ opacity: 0, scale: 0.75 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.75 }}
                        transition={{ duration: 0.16 }}
                        className="inline-flex items-center gap-1"
                      >
                        {finding.severity === "critical" ? (
                          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        )}
                        {severityLabel}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Badge>

                <Badge variant="neutral">
                  {finding.confidence === "high" ? "High confidence" : "Medium confidence"}
                </Badge>

                <h3 className="font-display text-base sm:text-lg font-semibold text-[var(--lc-ink)]">
                  {finding.ruleName}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--lc-muted)]">
                <FileCode2
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-colors duration-250",
                    isFixed ? "text-[var(--lc-safe)]" : "text-[var(--lc-leak)]",
                  )}
                  aria-hidden="true"
                />
                <code className="break-all font-mono text-[var(--lc-ink)]">
                  {finding.filePath}
                </code>
                <span className="font-mono text-[11px] tabular-nums text-[var(--lc-subtle)]">
                  Line {finding.line}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={isFixed ? "safeOutline" : "outline"}
                aria-pressed={isFixed}
                onClick={() => onToggleFixed(finding.id)}
              >
                {isFixed ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isFixed ? "Fixed" : "Mark as fixed"}
              </Button>

              <CollapsibleTrigger asChild>
                <Button type="button" size="sm" variant="secondary">
                  {isExpanded ? "Hide fix" : "How to fix"}
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform duration-200",
                      isExpanded && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </Button>
              </CollapsibleTrigger>
            </div>
          </div>

          {/* Masked secret & line preview */}
          <div className="mt-3.5 overflow-hidden rounded-lg border border-[var(--lc-border)] bg-[var(--lc-surface-inset)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lc-border)] px-3 py-1.5 text-[11px]">
              <span className="flex items-center gap-1.5 text-[var(--lc-subtle)]">
                <KeyRound className="h-3 w-3 text-[var(--lc-warning)]" aria-hidden="true" />
                Masked match
              </span>
              <code className="font-mono text-[var(--lc-warning)]">
                {finding.maskedValue}
              </code>
            </div>

            <div className="flex items-stretch overflow-x-auto font-mono text-xs leading-relaxed">
              <span
                aria-hidden="true"
                className="select-none border-r border-[var(--lc-border)] px-3 py-2.5 text-right tabular-nums text-[var(--lc-subtle)]"
              >
                {finding.line}
              </span>
              <pre className="px-3 py-2.5 text-[var(--lc-ink)]">
                <code>{finding.linePreview}</code>
              </pre>
            </div>
          </div>

          {/* Smooth expandable plain-English fix steps & copy fix command */}
          <CollapsibleContent forceMount>
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  key="fix-details"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 rounded-lg border border-[var(--lc-border)] bg-[var(--lc-surface-inset)]/70 p-4 text-sm">
                    <p className="leading-relaxed text-[var(--lc-ink)]">
                      {finding.explanation}
                    </p>

                    <Separator className="my-3" />

                    <h4 className="font-display text-sm font-semibold text-[var(--lc-safe)]">
                      How to fix this
                    </h4>
                    <ol className="mt-2.5 space-y-2 text-sm text-[var(--lc-muted)]">
                      {finding.fixSteps.map((step, stepIndex) => (
                        <li key={stepIndex} className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--lc-border)] bg-[var(--lc-surface)] font-mono text-[11px] font-semibold tabular-nums text-[var(--lc-safe)]">
                            {stepIndex + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--lc-border)] bg-[var(--lc-surface)] px-3 py-2">
                      <code className="truncate font-mono text-xs text-[var(--lc-ink)]">
                        {finding.copyFixCommand}
                      </code>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleCopyCommand}
                      >
                        {copiedCommand ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[var(--lc-safe)]" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy fix command
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CollapsibleContent>
        </div>
      </Collapsible>
    </motion.article>
  );
}
