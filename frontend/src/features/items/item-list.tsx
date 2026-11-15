import { LocationPath, SampleId } from "@labfetch/ui";
import type { ReactNode } from "react";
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
  /** Replaces the storage-status chip, e.g. "Low stock" on the dashboard. */
  statusChipFor?: (item: ItemSummary) => ReactNode;
};

export function locationSegments(item: ItemSummary): string[] | null {
  if (!item.location) return null;
  const { breadcrumb, slot_name: slotName } = item.location;
  return slotName ? [...breadcrumb, slotName] : breadcrumb;
}

/** Items with where they are (LabFetch item rows). Used by search, boxes and the dashboard. */
export function ItemList({ items, emptyMessage = "Nothing here", selectedIds, onToggleSelected, statusChipFor }: ItemListProps) {
  if (items.length === 0) return <EmptyState title={emptyMessage} />;
  return (
    <ul className="lf-list">
      {items.map((item) => {
        const segments = locationSegments(item);
        const isSelected = selectedIds?.has(item.id) ?? false;
        const details = [item.item_type_name, item.concentration, item.expiry_date && `expires ${formatDate(item.expiry_date)}`].filter(Boolean).join(" · ");
        return (
          <li key={item.id} className={isSelected ? "lf-item lf-item--selected" : "lf-item"}>
            {onToggleSelected && (
              <input type="checkbox" aria-label={`Select ${item.name}`} className="h-5 w-5 shrink-0 accent-[var(--lf-primary)]" checked={isSelected} onChange={() => onToggleSelected(item.id)} />
            )}
            <div className="lf-item__main">
              <Link to={`/items/${item.id}`} className="lf-item__name hover:underline">{item.name}</Link>
              {segments ? <LocationPath segments={segments} /> : <span className="lf-item__meta">No location</span>}
              {details && <span className="lf-item__meta">{details}</span>}
            </div>
            <div className="lf-item__side">
              <SampleId value={item.short_id} />
              {statusChipFor ? statusChipFor(item) : <StatusBadge status={item.status} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
