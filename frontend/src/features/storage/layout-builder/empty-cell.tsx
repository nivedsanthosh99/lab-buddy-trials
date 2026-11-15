import { useDroppable } from "@dnd-kit/core";

import { cn } from "@/lib/cn";

import { cellKey, type Cell } from "./layout-grid";

/** A free place in the builder, shown while editing so a location can be dropped there. */
export function EmptyCell({ cell }: { cell: Cell }) {
  const { setNodeRef, isOver } = useDroppable({ id: `cell-${cellKey(cell)}`, data: { cell } });
  return (
    <div
      ref={setNodeRef}
      style={{ gridRow: cell.row, gridColumn: cell.column }}
      aria-hidden
      className={cn(
        "min-h-12 rounded-md border border-dashed border-input",
        isOver && "border-[var(--lf-primary)] bg-[color-mix(in_oklch,var(--lf-primary)_10%,transparent)]",
      )}
    />
  );
}
