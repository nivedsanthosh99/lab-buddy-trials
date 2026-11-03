import { api } from "./http";
import type { Page, PendingScan, ScanResult } from "./types";

export const scanningApi = {
  resolve: (code: string) => api.get<ScanResult>("scan/resolve/", { code }),
  pendingScans: () => api.get<Page<PendingScan>>("pending-scans/"),
  addPendingScan: (scan: { scanned_text: string; storage_node?: number | null; slot_row?: number | null; slot_column?: number | null; note?: string }) =>
    api.post<PendingScan>("pending-scans/", scan),
  resolvePendingScan: (scanId: number, itemId: number | null) => api.post<PendingScan>(`pending-scans/${scanId}/resolve/`, { item: itemId }),
  publicItem: (token: string) => api.get<Record<string, string | null>>(`public/${encodeURIComponent(token)}/`),
};
