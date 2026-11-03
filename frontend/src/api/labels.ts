import { api, apiDownload } from "./http";
import type { LabelTemplate } from "./types";

export type PrintRequest = { template: number; item_ids?: number[]; whole_box?: number; storage_node_ids?: number[]; copies: number; skip_first: number };

export const labelsApi = {
  templates: () => api.get<LabelTemplate[]>("labels/templates/"),
  createTemplate: (template: Partial<LabelTemplate>) => api.post<LabelTemplate>("labels/templates/", template),
  updateTemplate: (templateId: number, changes: Partial<LabelTemplate>) => api.patch<LabelTemplate>(`labels/templates/${templateId}/`, changes),
  deleteTemplate: (templateId: number) => api.delete(`labels/templates/${templateId}/`),
  print: (request: PrintRequest) => apiDownload("labels/print/", { method: "POST", body: request }),
};
