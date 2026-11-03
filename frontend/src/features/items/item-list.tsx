import { Link } from "react-router";

import type { ItemSummary } from "@/api/types";
import { EmptyState } from "@/components/ui/page";
import { formatDate } from "@/lib/format";

import { StatusBadge } from "./status-badge";

type ItemListProps = {
  items: ItemSummary[];
  emptyMessage?: string;
  selectedIds?: Set<number>;
  onToggleSelected?: (itemId: number) => void;
};

/** Items with where they are. Used by search, boxes and the dashboard. */
export function ItemList({ items, emptyMessage = "Nothing here.", selectedIds, onToggleSelected }: ItemListProps) {
  if (items.length === 0) return <EmptyState>{emptyMessage}</EmptyState>;
  return (
    <ul className="divide-y divide-line rounded-card border border-line bg-surface">
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-3 p-3">
          {onToggleSelected && (
            <input
              type="checkbox"
              aria-label={`Select ${item.name}`}
              className="h-5 w-5"
              checked={selectedIds?.has(item.id) ?? false}
              onChange={() => onToggleSelected(item.id)}
            />
          )}
          <div className="min-w-0 flex-1">
            <Link to={`/items/${item.id}`} className="font-semibold hover:underline">{item.name}</Link>
            <p className="truncate text-sm text-ink-muted">
              {item.location ? `${item.location.breadcrumb.join(" › ")}${item.location.slot_name ? ` · ${item.location.slot_name}` : ""}` : "No location"}
              {item.item_type_name && ` · ${item.item_type_name}`}
              {item.expiry_date && ` · expires ${formatDate(item.expiry_date)}`}
            </p>
          </div>
          <StatusBadge status={item.status} />
        </li>
      ))}
    </ul>
  );
}
