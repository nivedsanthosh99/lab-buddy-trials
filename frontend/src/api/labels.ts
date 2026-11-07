import { api, apiDownload } from "./http";
import type { LabelSampleRow, LabelStock, LabelTemplate } from "./types";

export type PrintRequest = { template: number; from_queue?: boolean; item_ids?: number[]; whole_box?: number; storage_node_ids?: number[]; copies: number; skip_first: number };

export type LabelQueueEntry = {
  id: number;
  kind: "item" | "storage";
  item_id?: number;
  storage_node_id?: number;
  name: string;
  short_id: string;
  place: string;
};
export type LabelQueue = { entries: LabelQueueEntry[]; count: number; added_entry_ids: number[] };
export type QueueAddition = { item_ids?: number[]; storage_node_ids?: number[]; whole_box?: number };

export const labelsApi = {
  templates: () => api.get<LabelTemplate[]>("labels/templates/"),
  createTemplate: (template: Partial<LabelTemplate>) => api.post<LabelTemplate>("labels/templates/", template),
  updateTemplate: (templateId: number, changes: Partial<LabelTemplate>) => api.patch<LabelTemplate>(`labels/templates/${templateId}/`, changes),
  duplicateTemplate: (templateId: number) => api.post<LabelTemplate>(`labels/templates/${templateId}/duplicate/`),
  deleteTemplate: (templateId: number) => api.delete(`labels/templates/${templateId}/`),
  stocks: () => api.get<{ stocks: LabelStock[]; fields: Record<string, string>; code_values: Record<string, string> }>("labels/stocks/"),
  sampleRows: (preview: { item_ids?: string; box?: number } = {}) => api.get<LabelSampleRow[]>("labels/sample-rows/", preview),
  /** sideMm is the printed size: small QR codes are drawn with fewer, bigger squares. */
  codePictureUrl: (kind: string, value: string, sideMm?: number) =>
    `/api/labels/code.svg?kind=${encodeURIComponent(kind)}&value=${encodeURIComponent(value)}${sideMm ? `&side_mm=${sideMm.toFixed(1)}` : ""}`,
  codeSize: (kind: string, value: string, sideMm: number, printerDpi: number) =>
    api.get<{ modules: number | null; module_mm: number | null; dots_per_module: number | null; printed_side_mm?: number }>("labels/code-size/", {
      kind, value, side_mm: sideMm.toFixed(1), dpi: String(printerDpi),
    }),
  queue: () => api.get<LabelQueue>("labels/queue/"),
  addToQueue: (addition: QueueAddition) => api.post<LabelQueue>("labels/queue/", addition),
  removeFromQueue: (entryIds: number[]) => api.post<LabelQueue>("labels/queue/remove/", { entry_ids: entryIds }),
  clearQueue: () => api.post<LabelQueue>("labels/queue/clear/"),
  print: (request: PrintRequest) => apiDownload("labels/print/", { method: "POST", body: request }),
};
