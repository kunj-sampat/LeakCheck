import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-lg border p-4 text-sm [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg~*]:pl-7",
  {
    variants: {
      variant: {
        default: "border-[#233955] bg-[#16263C] text-[#EEF4FA]",
        warning:
          "border-[#FFC857]/35 bg-[#FFC857]/[0.07] text-[#EEF4FA] [&>svg]:text-[#FFC857]",
        leak:
          "border-[#FF6B6B]/40 bg-[#FF6B6B]/[0.08] text-[#EEF4FA] [&>svg]:text-[#FF6B6B]",
        safe:
          "border-[#3DDC97]/35 bg-[#3DDC97]/[0.07] text-[#EEF4FA] [&>svg]:text-[#3DDC97]",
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
      className={cn("mt-1 text-sm leading-relaxed text-[#C4D3E3]", className)}
      {...props}
    />
  );
}
