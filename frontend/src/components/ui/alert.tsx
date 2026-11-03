import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const alertStyles = {
  error: { icon: AlertTriangle, style: "border-danger/40 bg-danger-soft text-danger" },
  success: { icon: CheckCircle2, style: "border-ok/40 bg-ok-soft text-ok" },
  info: { icon: Info, style: "border-info/40 bg-info-soft text-info" },
};

export function Alert({ tone = "info", children }: { tone?: keyof typeof alertStyles; children: ReactNode }) {
  const { icon: Icon, style } = alertStyles[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2 rounded-control border p-3 text-sm", style)}>
      <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function ErrorMessage({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return <Alert tone="error">{message}</Alert>;
}
