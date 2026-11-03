import type { ItemStatus } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS } from "@/lib/format";

const STATUS_TONES: Record<ItemStatus, "ok" | "warn" | "neutral" | "danger"> = {
  in_storage: "ok",
  taken_out: "warn",
  used_up: "neutral",
  disposed: "danger",
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}
