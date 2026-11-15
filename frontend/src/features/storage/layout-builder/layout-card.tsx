import { useDraggable, useDroppable } from "@dnd-kit/core";
import { GripVertical, Lock, Plus } from "lucide-react";
import { Link } from "react-router";

import type { LayoutSide } from "@/api/storage";
import type { StorageNode } from "@/api/types";
import { FillBar } from "@/components/data/fill-bar";
import { cn } from "@/lib/cn";

import { kindLabel } from "../storage-labels";
import { cellKey, placeChildren, type Cell } from "./layout-grid";

type LayoutCardProps = {
  node: StorageNode;
  cell: Cell;
  /** What's inside this location, drawn small in its own arrangement. */
  inside: StorageNode[];
  isEditing: boolean;
  isBusy: boolean;
  onAddCopy: (node: StorageNode, side: LayoutSide) => void;
};

const SIDE_BUTTONS: { side: LayoutSide; label: string; className: string }[] = [
  { side: "above", label: "above", className: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2" },
  { side: "below", label: "below", className: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2" },
  { side: "left", label: "to the left", className: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2" },
  { side: "right", label: "to the right", className: "right-0 top-1/2 -translate-y-1/2 translate-x-1/2" },
];

/** One location in the builder. While editing it can be dragged, and + adds an empty copy on that side. */
export function LayoutCard({ node, cell, inside, isEditing, isBusy, onAddCopy }: LayoutCardProps) {
  const canOpen = node.access === "full";
  const draggable = useDraggable({ id: `node-${node.id}`, data: { nodeId: node.id, cell }, disabled: !isEditing });
  const droppable = useDroppable({ id: `cell-${cellKey(cell)}`, data: { cell }, disabled: !isEditing });

  return (
    <div
      ref={droppable.setNodeRef}
      style={{ gridRow: cell.row, gridColumn: cell.column }}
      className={cn("relative min-w-0", droppable.isOver && "rounded-lg ring-2 ring-[var(--lf-primary)]")}
    >
      <div
        ref={draggable.setNodeRef}
        style={draggable.transform ? { transform: `translate(${draggable.transform.x}px, ${draggable.transform.y}px)`, zIndex: 20 } : undefined}
        className={cn(
          "flex h-full flex-col gap-1 rounded-md border border-border bg-card px-2 py-1.5 text-small shadow-[var(--lf-shadow-sm)]",
          draggable.isDragging && "opacity-80 shadow-[var(--lf-shadow-lg)]",
        )}
      >
        <div className="flex items-baseline gap-1.5">
          {isEditing && (
            <button type="button" aria-label={`Move ${node.name}`} className="-ml-1 cursor-grab rounded-sm p-0.5 text-muted-foreground hover:bg-muted active:cursor-grabbing" {...draggable.listeners} {...draggable.attributes}>
              <GripVertical aria-hidden className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            {canOpen ? (
              <Link to={`/storage/${node.id}`} className="truncate font-bold text-foreground hover:underline">{node.name}</Link>
            ) : (
              <span className="flex items-center gap-1 truncate text-muted-foreground"><Lock aria-hidden className="h-3.5 w-3.5" />{node.name}</span>
            )}
            <span className="lf-mono ml-1.5 text-caption text-muted-foreground">{node.rows && node.columns ? `${node.rows}×${node.columns}` : kindLabel(node.kind)}</span>
          </div>
        </div>
        <FillBar used={node.total_used ?? null} capacity={node.total_capacity ?? null} countWhenUnknown={`${node.total_items ?? node.item_count ?? 0} items`} />
        {inside.length > 0 && <InsidePreview parent={node} inside={inside} />}
      </div>

      {isEditing && canOpen && SIDE_BUTTONS.map(({ side, label, className }) => (
        <button
          key={side}
          type="button"
          disabled={isBusy}
          aria-label={`Add an empty copy of ${node.name} ${label}`}
          title={`Add an empty copy ${label}`}
          onClick={() => onAddCopy(node, side)}
          className={cn(
            "absolute z-10 grid h-6 w-6 place-items-center rounded-full border border-dashed border-[var(--lf-primary)] bg-popover text-primary shadow-[var(--lf-shadow-sm)] hover:bg-[var(--lf-primary)] hover:text-[var(--lf-on-primary)] disabled:opacity-50",
            className,
          )}
        >
          <Plus aria-hidden className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  );
}

/** The next level down, drawn as small tiles in their own arrangement (racks on a shelf, boxes in a rack). Each opens its page. */
function InsidePreview({ parent, inside }: { parent: StorageNode; inside: StorageNode[] }) {
  const placed = placeChildren(inside, parent.child_layout);
  return (
    <div
      className="grid gap-0.5"
      style={{ gridTemplateColumns: `repeat(${Math.max(...placed.map((entry) => entry.cell.column))}, minmax(0, 1fr))` }}
      aria-label={`Inside ${parent.name}`}
    >
      {placed.map(({ node, cell }) => {
        const tileClasses = "lf-mono truncate rounded-sm bg-muted px-1 text-center text-[11px] leading-5 text-muted-foreground";
        return node.access === "full" ? (
          <Link
            key={node.id}
            to={`/storage/${node.id}`}
            style={{ gridRow: cell.row, gridColumn: cell.column }}
            title={`Go to ${node.name}`}
            className={cn(tileClasses, "hover:bg-[color-mix(in_oklch,var(--lf-primary)_16%,transparent)] hover:text-primary")}
          >
            {node.name}
          </Link>
        ) : (
          <span key={node.id} style={{ gridRow: cell.row, gridColumn: cell.column }} title={node.name} className={tileClasses}>
            {node.name}
          </span>
        );
      })}
    </div>
  );
}
