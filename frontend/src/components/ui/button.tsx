import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 rounded-control font-display font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white hover:bg-brand-strong dark:text-canvas",
        secondary: "border border-line-strong bg-surface text-ink hover:bg-canvas",
        ghost: "text-ink hover:bg-canvas",
        danger: "bg-danger text-white hover:opacity-90 dark:text-canvas",
      },
      size: {
        // "large" meets the 44 px touch target used at the bench with gloves on.
        normal: "h-10 px-4 text-sm",
        large: "h-14 px-6 text-base",
        small: "h-8 px-3 text-sm",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "normal" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonStyles>;

export function Button({ className, variant, size, type = "button", ...buttonProps }: ButtonProps) {
  return <button type={type} className={cn(buttonStyles({ variant, size }), className)} {...buttonProps} />;
}
