import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3DDC97] disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:translate-y-[0.5px]",
  {
    variants: {
      variant: {
        primary:
          "bg-[#3DDC97] text-[#0E1A2B] hover:bg-[#4EE2A1] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.3)]",
        secondary:
          "bg-[#1B2E48] text-[#EEF4FA] border border-[#2A4263] hover:bg-[#223958] hover:border-[#37567F]",
        outline:
          "border border-[#263E5C] bg-[#0E1A2B]/40 text-[#EEF4FA] hover:bg-[#1B2E48] hover:border-[#37567F]",
        ghost:
          "text-[#9FB4CC] hover:text-[#EEF4FA] hover:bg-[#1B2E48]/70",
        safeOutline:
          "border border-[#3DDC97]/45 bg-[#3DDC97]/12 text-[#3DDC97] hover:bg-[#3DDC97]/20",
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
