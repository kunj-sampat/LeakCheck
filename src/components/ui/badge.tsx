import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight transition-colors duration-200",
  {
    variants: {
      variant: {
        neutral: "border-[var(--lc-border)] bg-[var(--lc-surface-inset)] text-[var(--lc-muted)]",
        safe: "border-[var(--lc-safe)]/40 bg-[var(--lc-safe)]/12 text-[var(--lc-safe)]",
        leak: "border-[var(--lc-leak)]/45 bg-[var(--lc-leak)]/14 text-[var(--lc-leak)]",
        warning: "border-[var(--lc-warning)]/45 bg-[var(--lc-warning)]/14 text-[var(--lc-warning)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
