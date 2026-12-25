import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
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
      : "warning";

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{
        duration: 0.2,
        delay: Math.min(index * 0.03, 0.18),
        ease: "easeOut",
      }}
      className={cn(
        "relative overflow-hidden rounded-xl border bg-[#16263C] transition-colors duration-250",
        isFixed ? "border-[#3DDC97]/45" : "border-[#FF6B6B]/40",
      )}
    >
      {/* Left status rail transitions smoothly from red to green */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0 left-0 w-[3px] transition-colors duration-250",
          isFixed ? "bg-[#3DDC97]" : "bg-[#FF6B6B]",
        )}
      />

      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <div className="p-4 sm:p-5 pl-5 sm:pl-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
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

                <h3 className="font-display text-base sm:text-lg font-semibold text-[#EEF4FA]">
                  {finding.ruleName}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A6BAD0]">
                <FileCode2
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-colors duration-250",
                    isFixed ? "text-[#3DDC97]" : "text-[#FF6B6B]",
                  )}
                  aria-hidden="true"
                />
                <code className="break-all font-mono text-[#EEF4FA]">
                  {finding.filePath}
                </code>
                <span className="font-mono text-[11px] tabular-nums text-[#7B95B0]">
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
          <div className="mt-3.5 overflow-hidden rounded-lg border border-[#223752] bg-[#0E1A2B]/85">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1D314B] px-3 py-1.5 text-[11px]">
              <span className="flex items-center gap-1.5 text-[#7B95B0]">
                <KeyRound className="h-3 w-3 text-[#FFC857]" aria-hidden="true" />
                Masked match
              </span>
              <code className="font-mono text-[#FFC857]">
                {finding.maskedValue}
              </code>
            </div>

            <div className="flex items-stretch overflow-x-auto font-mono text-xs leading-relaxed">
              <span
                aria-hidden="true"
                className="select-none border-r border-[#1D314B] px-3 py-2.5 text-right tabular-nums text-[#7B95B0]"
              >
                {finding.line}
              </span>
              <pre className="px-3 py-2.5 text-[#EEF4FA]">
                <code>{finding.linePreview}</code>
              </pre>
            </div>
          </div>

          {/* Smooth expandable plain-English fix steps */}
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
                  <div className="mt-4 rounded-lg border border-[#223752] bg-[#0E1A2B]/65 p-4 text-sm">
                    <p className="leading-relaxed text-[#EEF4FA]">
                      {finding.explanation}
                    </p>

                    <Separator className="my-3" />

                    <h4 className="font-display text-sm font-semibold text-[#3DDC97]">
                      How to fix this
                    </h4>
                    <ol className="mt-2.5 space-y-2 text-sm text-[#C4D3E3]">
                      {finding.fixSteps.map((step, stepIndex) => (
                        <li key={stepIndex} className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#233955] bg-[#16263C] font-mono text-[11px] font-semibold tabular-nums text-[#3DDC97]">
                            {stepIndex + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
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
