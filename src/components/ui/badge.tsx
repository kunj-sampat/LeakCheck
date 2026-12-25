import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight transition-colors duration-200",
  {
    variants: {
      variant: {
        neutral: "border-[#263E5C] bg-[#0E1A2B]/80 text-[#9FB4CC]",
        safe: "border-[#3DDC97]/35 bg-[#3DDC97]/12 text-[#3DDC97]",
        leak: "border-[#FF6B6B]/40 bg-[#FF6B6B]/14 text-[#FF6B6B]",
        warning: "border-[#FFC857]/40 bg-[#FFC857]/12 text-[#FFC857]",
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
