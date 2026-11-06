import { api } from "./http";
import type { HistoryEvent, ItemDetail, ItemSummary, ItemType, Page, PublicLink } from "./types";

export type ItemForm = {
  name: string;
  item_type?: number | null;
  storage_node?: number | null;
  slot_row?: number | null;
  slot_column?: number | null;
  concentration?: string;
  quantity?: string | null;
  quantity_unit?: string;
  low_stock_threshold?: string | null;
  expiry_date?: string | null;
  lot_number?: string;
  lot_vendor?: string;
  external_barcode?: string;
  notes?: string;
  field_values?: Record<string, string>;
  aliases?: string[];
};

export type ItemSearch = {
  q?: string; status?: string; item_type?: number | string; owner?: string; inside?: number; page?: number;
  sort?: string; facets?: "true"; flag?: "low_stock" | "expiring" | "";
};

export type ItemAction =
  | "take-out" | "put-back" | "used-up" | "dispose" | "bring-back" | "trash" | "restore" | "undo" | "move" | "use-some" | "change-owner";

export const itemsApi = {
  search: (search: ItemSearch) => api.get<Page<ItemSummary>>("items/", search),
  get: (itemId: number) => api.get<ItemDetail>(`items/${itemId}/`),
  create: (form: ItemForm) => api.post<ItemDetail>("items/new/", form),
  update: (itemId: number, changes: Partial<ItemForm>) => api.patch<ItemDetail>(`items/${itemId}/`, changes),
  act: (itemId: number, action: ItemAction, details: Record<string, unknown> = {}) => api.post<ItemDetail>(`items/${itemId}/${action}/`, details),
  history: (itemId: number) => api.get<HistoryEvent[]>(`items/${itemId}/history/`),
  relatives: (itemId: number) => api.get<{ made_from: ItemSummary[]; made_into: ItemSummary[] }>(`items/${itemId}/relatives/`),
  aliquot: (itemId: number, request: { how_many: number; storage_node: number; start_row: number; start_column: number; quantity_each?: string | null }) =>
    api.post<{ created_ids: number[] }>(`items/${itemId}/aliquot/`, request),
  fillBox: (request: { storage_node: number; names: string[]; start_row: number; start_column: number; item_type?: number | null }) =>
    api.post<{ created_ids: number[] }>("items/fill-box/", request),
  trash: (page = 1) => api.get<Page<ItemSummary>>("items/trash/", { page }),
  itemTypes: () => api.get<ItemType[]>("item-types/"),
  createItemType: (name: string) => api.post<ItemType>("item-types/", { name }),
  addField: (itemTypeId: number, field: { key: string; label: string; kind: string; choices?: string[] }) => api.post(`item-types/${itemTypeId}/fields/`, field),
  /** `confirmName` is the field's name typed back; needed when items have values in it. */
  removeField: (itemTypeId: number, fieldId: number, confirmName = "") =>
    api.delete(`item-types/${itemTypeId}/fields/${fieldId}/?confirm=${encodeURIComponent(confirmName)}`),
  lots: (typedText: string) => api.get<{ id: number; lot_number: string; vendor: string }[]>("lots/", { q: typedText }),
  qrCodeUrl: (itemId: number) => `/api/qr/items/${itemId}.svg`,
  publicLinks: (itemId: number) => api.get<PublicLink[]>(`items/${itemId}/public-links/`),
  createPublicLink: (itemId: number, shownFields: string[]) => api.post<PublicLink>(`items/${itemId}/public-links/`, { shown_fields: shownFields }),
  revokePublicLink: (itemId: number, linkId: number) => api.post<PublicLink>(`items/${itemId}/public-links/${linkId}/revoke/`),
};
