/** Shapes of the data the API sends. They mirror the Django serializers. */

export type Visibility = "organization" | "groups" | "private";
export type ItemStatus = "in_storage" | "taken_out" | "used_up" | "disposed";

export type Page<Record> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Record[];
  suggestions?: string[];
  facets?: Facets;
};

export type Session = {
  is_set_up: boolean;
  /** A demo install: anyone can sign in as admin / admin. */
  demo_mode?: boolean;
  signed_in: boolean;
  pending_step?: "verify_two_factor" | "enroll_two_factor" | null;
  needs_two_factor_enrollment?: boolean;
  user?: { id: number; email: string; display_name: string; has_two_factor: boolean; lab_name: string };
  lab_permissions?: string[];
  any_scope_permissions?: string[];
};

export type NextLoginStep = { next_step: "verify_two_factor" | "enroll_two_factor" | "signed_in"; recovery_codes?: string[] };

export type Location = {
  storage_node_id: number;
  storage_node_name: string;
  breadcrumb: string[];
  slot_row: number | null;
  slot_column: number | null;
  slot_name: string;
};

export type ItemSummary = {
  id: number;
  short_id: string;
  name: string;
  item_type: number | null;
  item_type_name: string | null;
  status: ItemStatus;
  owner: number;
  owner_name: string;
  location: Location | null;
  concentration: string;
  quantity: string | null;
  quantity_unit: string;
  expiry_date: string | null;
  visibility: Visibility;
  item_type_preset: string;
  expiry_state: "expiring" | "expired" | null;
};

export type Facets = {
  item_type: { id: number | null; name: string; preset_key: string; count: number }[];
  status: { value: ItemStatus; name: string; count: number }[];
};

export type ItemDetail = ItemSummary & {
  external_barcode: string;
  shares_slot: boolean;
  low_stock_threshold: string | null;
  is_low_on_stock: boolean;
  lot: number | null;
  lot_details: { lot_number: string; vendor: string; catalog_number: string; expiry_date: string | null } | null;
  made_from: number | null;
  is_aliquot: boolean;
  notes: string;
  field_values: Record<string, string>;
  aliases: string[];
  visible_group_ids: number[];
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type HistoryEvent = {
  id: number;
  kind: string;
  summary: string;
  reason: string;
  actor_name: string | null;
  created_at: string;
  details: Record<string, unknown>;
};

export type FieldDefinition = { id: number; key: string; label: string; kind: "text" | "long_text" | "number" | "date" | "choice" | "link"; choices: string[];
  /** How many items have a value in this field. */
  items_with_value?: number | null;
};
export type ItemType = {
  id: number;
  name: string;
  preset_key: string;
  description: string;
  field_definitions: FieldDefinition[];
  /** How many items (trash included) are of this type. Only for people who manage item types. */
  item_count?: number | null;
};

export type ChildLayout = "vertical" | "horizontal";
export type StorageAccess = "full" | "navigation_only" | "private_placeholder";
export type StorageNode = {
  id: number;
  parent: number | null;
  name: string;
  kind: string;
  short_id?: string;
  temperature_label?: string;
  notes?: string;
  rows?: number | null;
  columns?: number | null;
  slot_naming?: "letter_number" | "numbers";
  capacity?: number | null;
  usual_item_type?: number | null;
  owner_group?: number | null;
  visibility?: Visibility;
  visible_group_ids?: number[];
  depth: number;
  sort_order: number;
  item_count: number | null;
  /** Everything inside this location, boxes within boxes included. */
  total_items?: number;
  /** Slots in all sized boxes inside; null when none has a size. */
  total_capacity?: number | null;
  total_used?: number | null;
  /** Where this sits inside its parent, counted from 1. */
  layout_row?: number | null;
  layout_column?: number | null;
  /** How the locations inside this one line up. */
  child_layout?: ChildLayout;
  access: StorageAccess;
};

export type SlotPosition = { slot_row: number; slot_column: number };
export type NodeContents = {
  node: StorageNode;
  breadcrumb: { id: number; name: string }[];
  items: ItemSummary[];
  hidden_slots: SlotPosition[];
  next_free_slot: SlotPosition | null;
};

export type ScanResult = { kind: "item" | "storage_node" | "no_access" | "unknown"; id: number | null; owning_group_name: string | null };
export type PendingScan = { id: number; scanned_text: string; scanned_by_name: string; storage_node: number | null; storage_node_name: string | null; slot_row: number | null; slot_column: number | null; note: string; created_at: string };
export type PublicLink = { id: number; token: string; shown_fields: string[]; expires_at: string | null; is_active: boolean; created_at: string };

export type LabelShape = "rect" | "rounded" | "circle" | "wrap";
export type LabelElementKind = "field" | "text" | "qr" | "barcode" | "datamatrix" | "divider";

/** One part of a label. Positions and sizes are pixels at 96 dpi from the label's top left. */
export type LabelElement = {
  id: string;
  kind: LabelElementKind;
  x: number;
  y: number;
  width: number;
  height: number;
  field?: string;
  text?: string;
  code_value?: "link" | "short_id";
  show_code_text?: boolean;
  font_size?: number;
  bold?: boolean;
  mono?: boolean;
  caps?: boolean;
  align?: "left" | "center" | "right";
};

export type LabelTemplate = {
  id: number;
  name: string;
  built_in_key: string;
  stock_key: string;
  shape: LabelShape;
  printable_width_mm: string | null;
  /** The printer's resolution; codes are fitted to whole printer dots. */
  printer_dpi: number;
  elements: LabelElement[];
  version: number;
  layout: "sheet" | "roll";
  label_width_mm: string;
  label_height_mm: string;
  page_width_mm: string;
  page_height_mm: string;
  columns: number;
  rows: number;
  margin_top_mm: string;
  margin_left_mm: string;
  gap_horizontal_mm: string;
  gap_vertical_mm: string;
  labels_per_page: number;
};

export type LabelStock = {
  key: string;
  group: string;
  name: string;
  width_mm: number;
  height_mm: number;
  shape: LabelShape;
  printable_width_mm?: number;
  note: string;
  sheet?: { page_width_mm: number; page_height_mm: number; columns: number; rows: number; margin_top_mm: number; margin_left_mm: number; gap_horizontal_mm: number; gap_vertical_mm: number };
};

export type LabelSampleRow = { item_id: number; values: Record<string, string>; code_values: { link: string; short_id: string } };

export type ImportJob = { id: number; file_name: string; status: "previewing" | "saved" | "undone"; headers: string[]; column_mapping: Record<string, string>; target_storage_node: number | null; created_item_ids: number[] };
export type ImportResults = { total_rows: number; rows_ok: number; rows_with_problems: number; rows: { row_number: number; name: string; place: string; problems: string[] }[] };

export type Person = { id: number; display_name: string; email?: string; is_active?: boolean; has_two_factor?: boolean; group_ids?: number[]; has_accepted_invitation?: boolean; last_login?: string | null };
export type Group = { id: number; name: string; description: string; parent: number | null; member_count: number };
export type Membership = { id: number; user: number; user_name: string; group: number; is_group_admin: boolean };
export type Role = { id: number; name: string; description: string; built_in_key: string; permission_codes: string[] };
export type Permission = { code: string; description: string };
export type Grant = { id: number; user: number | null; group: number | null; principal_name: string; role: number; role_name: string; scope_type: string; scope_name: string };
export type LabSettings = { id: number; name: string; require_two_factor: boolean; expiry_warning_days: number };

export type DashboardStats = {
  records: number;
  added_this_week: number;
  flagged: number;
  low_on_stock: number;
  expiring: number;
  free_positions: number | null;
  free_share: number | null;
  pending_scans: number;
};

export type StorageUnitTile = {
  id: number;
  name: string;
  short_id: string;
  kind: string;
  temperature_label: string;
  item_count: number;
  box_count: number;
  capacity: number | null;
  used: number | null;
};

export type ActivityEntry = HistoryEvent & { item: number; item_name: string; item_short_id: string };

export type Dashboard = {
  stats: DashboardStats;
  storage_units: StorageUnitTile[];
  recent_activity: ActivityEntry[];
  low_on_stock: ItemSummary[];
  expiring_soon: ItemSummary[];
  taken_out_by_me: ItemSummary[];
  pending_scan_count: number;
  nearly_full_boxes: { id: number; name: string; filled: number; capacity: number }[];
  expiry_warning_days: number;
};
