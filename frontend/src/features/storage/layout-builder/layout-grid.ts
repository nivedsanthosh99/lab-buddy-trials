/** Positions for the layout builder: which cell each location takes inside its parent. */
import type { StorageNode } from "@/api/types";

export type Cell = { row: number; column: number };

/** A location's cell. Old data without one falls in line after the others. */
export function cellOf(node: StorageNode, fallbackIndex: number, direction: StorageNode["child_layout"]): Cell {
  if (node.layout_row && node.layout_column) return { row: node.layout_row, column: node.layout_column };
  return direction === "horizontal" ? { row: 1, column: fallbackIndex + 1 } : { row: fallbackIndex + 1, column: 1 };
}

export type PlacedNode = { node: StorageNode; cell: Cell };

export function placeChildren(children: StorageNode[], direction: StorageNode["child_layout"]): PlacedNode[] {
  return children.map((child, index) => ({ node: child, cell: cellOf(child, index, direction) }));
}

/** How many rows and columns to draw. While editing, one spare row and column for dropping into. */
export function gridSize(placed: PlacedNode[], withSpare: boolean): { rows: number; columns: number } {
  const rows = Math.max(1, ...placed.map((entry) => entry.cell.row));
  const columns = Math.max(1, ...placed.map((entry) => entry.cell.column));
  return withSpare ? { rows: rows + 1, columns: columns + 1 } : { rows, columns };
}

export function cellKey(cell: Cell): string {
  return `${cell.row}:${cell.column}`;
}
