import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-lg border p-4 text-sm [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg~*]:pl-7",
  {
    variants: {
      variant: {
        default: "border-[var(--lc-border)] bg-[var(--lc-surface)] text-[var(--lc-ink)]",
        warning:
          "border-[var(--lc-warning)]/40 bg-[var(--lc-warning)]/[0.08] text-[var(--lc-ink)] [&>svg]:text-[var(--lc-warning)]",
        leak:
          "border-[var(--lc-leak)]/45 bg-[var(--lc-leak)]/[0.08] text-[var(--lc-ink)] [&>svg]:text-[var(--lc-leak)]",
        safe:
          "border-[var(--lc-safe)]/40 bg-[var(--lc-safe)]/[0.08] text-[var(--lc-ink)] [&>svg]:text-[var(--lc-safe)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface AlertProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, ...props }: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

export function AlertTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("font-display font-semibold leading-snug tracking-tight", className)}
      {...props}
    />
  );
}

export function AlertDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <div
      className={cn("mt-1 text-sm leading-relaxed text-[var(--lc-muted)]", className)}
      {...props}
    />
  );
}
