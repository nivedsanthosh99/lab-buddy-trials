import { StatusChip } from "@labfetch/ui";
import type { ReactNode } from "react";

const DESIGN_SYSTEM_TONES = { neutral: "neutral", ok: "success", warn: "warning", danger: "danger", info: "info" } as const;

/** The LabFetch status chip: icon + word + colour. Always pass words as children. */
export function Badge({ tone = "neutral", children, className }: { tone?: keyof typeof DESIGN_SYSTEM_TONES; children: ReactNode; className?: string }) {
  return <StatusChip status={DESIGN_SYSTEM_TONES[tone]} className={className}>{children}</StatusChip>;
}
