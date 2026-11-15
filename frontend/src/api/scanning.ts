import { api } from "./http";
import type { Page, PendingScan, ScanResult } from "./types";

export type LiveScanList = { id: number; name: string; started_at: string; is_open: boolean; scan_count: number };
export type LiveScan = {
  id: number;
  scanned_text: string;
  scanned_at: string;
  kind: "item" | "storage_node" | "no_access" | "unknown";
  item?: { id: number; name: string; short_id: string; status: string; type_name: string; place: string };
  storage_node?: { id: number; name: string; short_id: string };
  owning_group_name?: string;
};

export const liveScansApi = {
  /** The person's open list, if they have one (the phone sends scans there). */
  current: () => api.get<{ list: LiveScanList | null }>("live-scans/"),
  start: () => api.post<{ list: LiveScanList }>("live-scans/"),
  /** Scans after `after` (a scan id), so the computer only fetches what's new. */
  read: (listId: number, after: number) => api.get<{ list: LiveScanList; scans: LiveScan[] }>(`live-scans/${listId}/`, { after: String(after) }),
  add: (listId: number, code: string) => api.post<{ scan: LiveScan }>(`live-scans/${listId}/scans/`, { code }),
  remove: (listId: number, scanId: number) => api.post<void>(`live-scans/${listId}/scans/${scanId}/remove/`),
  end: (listId: number) => api.post<{ list: LiveScanList }>(`live-scans/${listId}/end/`),
  /** Saves the list under a name, so it's kept after it ends. */
  save: (listId: number, name: string) => api.patch<{ list: LiveScanList }>(`live-scans/${listId}/`, { name }),
  saved: () => api.get<{ lists: LiveScanList[] }>("live-scans/saved/"),
  deleteList: (listId: number) => api.delete(`live-scans/${listId}/`),
  phoneLinkQrUrl: "/api/live-scans/phone-link.svg",
};

export const scanningApi = {
  resolve: (code: string) => api.get<ScanResult>("scan/resolve/", { code }),
  pendingScans: () => api.get<Page<PendingScan>>("pending-scans/"),
  addPendingScan: (scan: { scanned_text: string; storage_node?: number | null; slot_row?: number | null; slot_column?: number | null; note?: string }) =>
    api.post<PendingScan>("pending-scans/", scan),
  resolvePendingScan: (scanId: number, itemId: number | null) => api.post<PendingScan>(`pending-scans/${scanId}/resolve/`, { item: itemId }),
  publicItem: (token: string) => api.get<Record<string, string | null>>(`public/${encodeURIComponent(token)}/`),
};
