import { Button as LabFetchButton } from "@labfetch/ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

type ButtonProps = ComponentProps<"button"> & {
  /** One `primary` per screen (the main action). Everything else is `secondary`. */
  variant?: "primary" | "secondary" | "ghost" | "danger";
  /** `normal` is 48 px (gloved hands), `large` 56 px, `small` 40 px for dense desktop rows only. */
  size?: "normal" | "large" | "small" | "icon";
  fullWidth?: boolean;
  loading?: boolean;
};

const DESIGN_SYSTEM_SIZES = { normal: "default", large: "large", small: "compact", icon: "compact" } as const;

/** The LabFetch button, with sizes named the way this app uses them. */
export function Button({ variant = "secondary", size = "normal", className, ...buttonProps }: ButtonProps) {
  return (
    <LabFetchButton
      variant={variant}
      size={DESIGN_SYSTEM_SIZES[size]}
      // Icons never shrink away when a label is long.
      className={cn("[&_svg]:shrink-0", size === "icon" && "!w-10 !px-0", className)}
      {...buttonProps}
    />
  );
}
