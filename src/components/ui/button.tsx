import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lc-safe)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:translate-y-[0.5px]",
  {
    variants: {
      variant: {
        primary:
          "bg-[#3DDC97] text-[#0E1A2B] hover:bg-[#4EE2A1] font-semibold shadow-xs",
        secondary:
          "bg-[var(--lc-surface-elevated)] text-[var(--lc-ink)] border border-[var(--lc-border)] hover:opacity-90",
        outline:
          "border border-[var(--lc-border)] bg-[var(--lc-surface-inset)]/60 text-[var(--lc-ink)] hover:bg-[var(--lc-surface-elevated)]",
        ghost:
          "text-[var(--lc-muted)] hover:text-[var(--lc-ink)] hover:bg-[var(--lc-surface-elevated)]",
        safeOutline:
          "border border-[var(--lc-safe)]/45 bg-[var(--lc-safe)]/12 text-[var(--lc-safe)] hover:bg-[var(--lc-safe)]/20",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3 text-xs rounded-md",
        lg: "h-10 px-5 text-sm rounded-lg",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
