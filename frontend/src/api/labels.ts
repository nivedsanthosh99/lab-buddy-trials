import { api, apiDownload } from "./http";
import type { LabelSampleRow, LabelStock, LabelTemplate } from "./types";

export type PrintRequest = { template: number; item_ids?: number[]; whole_box?: number; storage_node_ids?: number[]; copies: number; skip_first: number };

export const labelsApi = {
  templates: () => api.get<LabelTemplate[]>("labels/templates/"),
  createTemplate: (template: Partial<LabelTemplate>) => api.post<LabelTemplate>("labels/templates/", template),
  updateTemplate: (templateId: number, changes: Partial<LabelTemplate>) => api.patch<LabelTemplate>(`labels/templates/${templateId}/`, changes),
  duplicateTemplate: (templateId: number) => api.post<LabelTemplate>(`labels/templates/${templateId}/duplicate/`),
  deleteTemplate: (templateId: number) => api.delete(`labels/templates/${templateId}/`),
  stocks: () => api.get<{ stocks: LabelStock[]; fields: Record<string, string>; code_values: Record<string, string> }>("labels/stocks/"),
  sampleRows: (preview: { item_ids?: string; box?: number } = {}) => api.get<LabelSampleRow[]>("labels/sample-rows/", preview),
  codePictureUrl: (kind: string, value: string) => `/api/labels/code.svg?kind=${encodeURIComponent(kind)}&value=${encodeURIComponent(value)}`,
  print: (request: PrintRequest) => apiDownload("labels/print/", { method: "POST", body: request }),
};
