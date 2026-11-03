import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const toneStyles = {
  neutral: "bg-canvas text-ink-muted border-line",
  ok: "bg-ok-soft text-ok border-ok/30",
  warn: "bg-warn-soft text-warn border-warn/30",
  danger: "bg-danger-soft text-danger border-danger/30",
  info: "bg-info-soft text-info border-info/30",
};

/** Always pass words as children: colour alone never carries meaning. */
export function Badge({ tone = "neutral", children, className }: { tone?: keyof typeof toneStyles; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold", toneStyles[tone], className)}>
      {children}
    </span>
  );
}
