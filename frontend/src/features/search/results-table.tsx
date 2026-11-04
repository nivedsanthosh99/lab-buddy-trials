import { SampleId } from "@labfetch/ui";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Link } from "react-router";

import type { ItemSummary } from "@/api/types";
import { TypePill } from "@/components/data/type-pill";
import { StatusBadge } from "@/features/items/status-badge";
import { formatQuantity } from "@/lib/format";

type ResultsTableProps = {
  items: ItemSummary[];
  sort: string;
  onSort: (column: string) => void;
  selectedIds: Set<number>;
  onToggleSelected: (itemId: number) => void;
};

const COLUMNS = [
  { key: "short_id", label: "ID" },
  { key: "name", label: "Item" },
  { key: "location", label: "Location" },
  { key: "quantity", label: "On hand", numeric: true },
  { key: "expiry", label: "Status" },
];

/** Search results: location is a first-class column, because people search to go and get the thing. */
export function ResultsTable({ items, sort, onSort, selectedIds, onToggleSelected }: ResultsTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="data-table">
        <thead>
          <tr>
            <th className="w-10"><span className="sr-only">Select</span></th>
            {COLUMNS.map((column) => (
              <th key={column.key} className={column.numeric ? "!text-right" : undefined} aria-sort={sort === column.key ? "ascending" : sort === `-${column.key}` ? "descending" : "none"}>
                <SortButton column={column.key} label={column.label} sort={sort} onSort={onSort} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} aria-selected={selectedIds.has(item.id)}>
              <td>
                <input type="checkbox" aria-label={`Select ${item.name}`} className="h-4 w-4 accent-[var(--lf-primary)]" checked={selectedIds.has(item.id)} onChange={() => onToggleSelected(item.id)} />
              </td>
              <td><SampleId value={item.short_id} appearance="plain" /></td>
              <td className="py-1.5">
                <div className="flex items-center gap-2">
                  <TypePill presetKey={item.item_type_preset} name={item.item_type_name} />
                  <Link to={`/items/${item.id}`} className="font-bold text-foreground hover:underline">{item.name}</Link>
                </div>
                {item.concentration && <div className="lf-mono text-caption text-muted-foreground">{item.concentration}</div>}
              </td>
              <td><LocationLink item={item} /></td>
              <td className="numeric">{formatQuantity(item.quantity, item.quantity_unit) || <span className="text-muted-foreground">—</span>}</td>
              <td><ItemStateChip item={item} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SortButton({ column, label, sort, onSort }: { column: string; label: string; sort: string; onSort: (column: string) => void }) {
  const isAscending = sort === column;
  const isDescending = sort === `-${column}`;
  return (
    <button type="button" className="group inline-flex items-center gap-1 uppercase" onClick={() => onSort(column)}>
      {label}
      {isDescending ? <ChevronDown aria-hidden className="h-3 w-3 text-primary" /> : <ChevronUp aria-hidden className={`h-3 w-3 ${isAscending ? "text-primary" : "opacity-0 group-hover:opacity-60"}`} />}
    </button>
  );
}

/** Freezer › Rack › Box › Slot in mono; opens the box with the slot highlighted. */
export function LocationLink({ item }: { item: ItemSummary }) {
  if (!item.location) return <span className="text-small text-muted-foreground">No location</span>;
  const { storage_node_id: nodeId, breadcrumb, slot_name: slotName } = item.location;
  return (
    <Link to={`/storage/${nodeId}${slotName ? `?found=${encodeURIComponent(slotName)}` : ""}`} className="lf-mono block max-w-[16rem] truncate text-small text-muted-foreground hover:text-primary" title={[...breadcrumb, slotName].filter(Boolean).join(" › ")} dir="rtl">
      {/* Shown right-to-left so a long path cuts from the left and the slot stays visible. */}
      <bdi>{breadcrumb.join(" / ")}{slotName && <strong className="text-foreground"> / {slotName}</strong>}</bdi>
    </Link>
  );
}

/** Expiry beats storage status when it matters: expired, expiring, otherwise in storage / taken out. */
export function ItemStateChip({ item }: { item: ItemSummary }) {
  if (item.status === "in_storage" || item.status === "taken_out") {
    if (item.expiry_state === "expired") return <span className="lf-chip lf-chip--danger">✕ Expired</span>;
    if (item.expiry_state === "expiring") return <span className="lf-chip lf-chip--warning">◷ Expiring</span>;
  }
  return <StatusBadge status={item.status} />;
}
