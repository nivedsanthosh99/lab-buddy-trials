import type { ItemStatus } from "@/api/types";

export const STATUS_LABELS: Record<ItemStatus, string> = {
  in_storage: "In storage",
  taken_out: "Taken out",
  used_up: "Used up",
  disposed: "Disposed",
};

export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  return new Date(isoDate).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(isoDate: string): string {
  return new Date(isoDate).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function formatQuantity(quantity: string | null, unit: string): string {
  if (quantity === null || quantity === undefined) return "";
  return `${Number(quantity).toLocaleString()} ${unit}`.trim();
}
