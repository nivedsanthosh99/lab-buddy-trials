import { api, apiDownload, apiRequest } from "./http";
import type { ImportJob, ImportResults } from "./types";

export type UploadedImport = { job: ImportJob; sample_rows: string[][]; row_count: number; targets: Record<string, string> };

export type SheetRowToSave = { values: Record<string, string>; pending_scan?: number };
export type SheetResult = { saved: boolean; item_ids: number[]; rows: { row_number: number; place: string; problems: string[] }[] };

export const transferApi = {
  /** Checks rows typed in the sheet. Saves nothing. */
  checkSheet: (rows: SheetRowToSave[]) => api.post<SheetResult>("items/sheet/check/", { rows }),
  /** Saves the rows, but only if every one of them is fine. */
  saveSheet: (rows: SheetRowToSave[]) => api.post<SheetResult>("items/sheet/save/", { rows }),
  upload: (file: File, targetStorageNode: number | null) => {
    const form = new FormData();
    form.append("file", file);
    if (targetStorageNode) form.append("target_storage_node", String(targetStorageNode));
    return apiRequest<UploadedImport>("imports/", { method: "POST", body: form });
  },
  preview: (jobId: number, columnMapping: Record<string, string>, targetStorageNode: number | null) =>
    api.post<{ job: ImportJob; results: ImportResults }>(`imports/${jobId}/preview/`, { column_mapping: columnMapping, target_storage_node: targetStorageNode }),
  save: (jobId: number, columnMapping: Record<string, string>, targetStorageNode: number | null) =>
    api.post<{ job: ImportJob; results: ImportResults }>(`imports/${jobId}/save/`, { column_mapping: columnMapping, target_storage_node: targetStorageNode }),
  undo: (jobId: number) => api.post<ImportJob>(`imports/${jobId}/undo/`),
  recentImports: () => api.get<ImportJob[]>("imports/"),
  exportItems: (filters: Record<string, string | number | undefined>) => apiDownload("export/items.csv", { query: filters }),
  downloadBackup: () => apiDownload("backup/", { method: "POST" }),
};
