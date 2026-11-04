import { api } from "./http";
import type { ChildLayout, NodeContents, StorageNode, Visibility } from "./types";

export type LayoutSide = "above" | "below" | "left" | "right";

export type NewStorageNode = {
  parent?: number | null;
  name: string;
  kind: string;
  temperature_label?: string;
  rows?: number | null;
  columns?: number | null;
  usual_item_type?: number | null;
};

export const storageApi = {
  tree: () => api.get<StorageNode[]>("storage/tree/"),
  contents: (nodeId: number) => api.get<NodeContents>(`storage/nodes/${nodeId}/contents/`),
  create: (node: NewStorageNode) => api.post<StorageNode>("storage/nodes/", node),
  update: (nodeId: number, changes: Partial<StorageNode>) => api.patch<StorageNode>(`storage/nodes/${nodeId}/`, changes),
  move: (nodeId: number, parentId: number | null) => api.post<StorageNode>(`storage/nodes/${nodeId}/move/`, { parent: parentId }),
  archive: (nodeId: number) => api.post<void>(`storage/nodes/${nodeId}/archive/`),
  setVisibility: (nodeId: number, visibility: Visibility, groupIds: number[]) =>
    api.post<StorageNode>(`storage/nodes/${nodeId}/visibility/`, { visibility, visible_group_ids: groupIds, include_contents: true }),
  addBoxes: (nodeId: number, request: { count: number; name_pattern: string; box_size: string; rows?: number; columns?: number; first_number: number }) =>
    api.post<StorageNode[]>(`storage/nodes/${nodeId}/add-boxes/`, request),
  starterTemplates: () => api.get<{ templates: { key: string; title: string }[]; box_sizes: string[] }>("storage/templates/"),
  createFromTemplate: (templateKey: string, name: string, parentId: number | null) =>
    api.post<StorageNode>("storage/templates/", { template_key: templateKey, name, parent: parentId }),
  /** Everything inside in one column (top to bottom) or one row (side by side). */
  arrange: (nodeId: number, direction: ChildLayout) => api.post<void>(`storage/nodes/${nodeId}/arrange/`, { direction }),
  /** New places inside the parent, for one or more locations. */
  rearrange: (parentId: number, cells: { id: number; row: number; column: number }[]) =>
    api.post<void>(`storage/nodes/${parentId}/rearrange/`, { cells }),
  /** An identical, empty copy of a location next to it. */
  copyBeside: (nodeId: number, side: LayoutSide) => api.post<StorageNode>(`storage/nodes/${nodeId}/copy-beside/`, { side }),
  boxMapUrl: (nodeId: number) => `storage/nodes/${nodeId}/box-map.pdf`,
};
