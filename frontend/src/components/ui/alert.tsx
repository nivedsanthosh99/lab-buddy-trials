import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const alertStyles = {
  error: { icon: AlertTriangle, style: "bg-danger-bg text-danger-text" },
  success: { icon: CheckCircle2, style: "bg-success-bg text-success-text" },
  info: { icon: Info, style: "bg-info-bg text-info-text" },
  warning: { icon: AlertTriangle, style: "bg-[var(--lf-warning-bg)] text-[var(--lf-warning-text)]" },
};

export function Alert({ tone = "info", children }: { tone?: keyof typeof alertStyles; children: ReactNode }) {
  const { icon: Icon, style } = alertStyles[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2 rounded-md p-3 text-small", style)}>
      <Icon aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function ErrorMessage({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return <Alert tone="error">{message}</Alert>;
}
