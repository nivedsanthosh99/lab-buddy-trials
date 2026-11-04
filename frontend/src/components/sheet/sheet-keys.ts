/** Excel's keyboard shortcuts for the sheet when no cell is being edited. */
import type { KeyboardEvent } from "react";

import type { CellPosition } from "./cell-address";
import type { Cells } from "./sheet-operations";
import type { SheetEditor } from "./use-sheet-editor";

const PAGE_ROWS = 10;

export const ARROW_STEPS: Record<string, [number, number] | undefined> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/**
 * Ctrl+arrow: to the edge of the block of filled cells, or to the next filled
 * cell, or to the edge of the sheet, the way Excel jumps.
 */
export function jumpToDataEdge(cells: Cells, start: CellPosition, rowStep: number, columnStep: number, columnCount: number): CellPosition {
  const isFilled = (position: CellPosition) => (cells[position.row]?.[position.column] ?? "") !== "";
  const isInside = (position: CellPosition) => position.row >= 0 && position.row < cells.length && position.column >= 0 && position.column < columnCount;
  const stepFrom = (position: CellPosition) => ({ row: position.row + rowStep, column: position.column + columnStep });

  let current = start;
  let next = stepFrom(current);
  if (!isInside(next)) return current;

  if (isFilled(current) && isFilled(next)) {
    while (isInside(next) && isFilled(next)) {
      current = next;
      next = stepFrom(current);
    }
    return current;
  }
  while (isInside(next)) {
    current = next;
    if (isFilled(current)) return current;
    next = stepFrom(current);
  }
  return current;
}

/** Returns true when the key was a sheet shortcut (and was handled). */
export function handleSheetKey(event: KeyboardEvent, editor: SheetEditor, cells: Cells, columnCount: number, canChangeRows: boolean): boolean {
  const withCommand = event.ctrlKey || event.metaKey;
  const key = event.key;
  const { focus, anchor, selection } = editor;

  const arrowStep = ARROW_STEPS[key];
  if (arrowStep) {
    const [rowStep, columnStep] = arrowStep;
    const target = withCommand
      ? jumpToDataEdge(cells, focus, rowStep, columnStep, columnCount)
      : { row: focus.row + rowStep, column: focus.column + columnStep };
    editor.select(target, event.shiftKey);
    return true;
  }

  if (withCommand) {
    switch (key.toLowerCase()) {
      case "d": editor.fillDown(); return true;
      case "r": editor.fillRight(); return true;
      case "z": if (event.shiftKey) editor.redo(); else editor.undo(); return true;
      case "y": editor.redo(); return true;
      case "a": editor.selectRange({ top: 0, left: 0, bottom: cells.length - 1, right: columnCount - 1 }); return true;
      case ";": editor.change(cellsWithValue(cells, anchor, todayIso())); return true;
      case "home": editor.select({ row: 0, column: 0 }, event.shiftKey); return true;
      case "end": editor.select({ row: cells.length - 1, column: columnCount - 1 }, event.shiftKey); return true;
      case "+":
      case "=":
        if (canChangeRows) editor.insertRowsAtSelection("above");
        return canChangeRows;
      case "-":
        if (canChangeRows) editor.deleteSelectedRows();
        return canChangeRows;
      case " ":
        editor.selectRange({ top: 0, bottom: cells.length - 1, left: selection.left, right: selection.right });
        return true;
      default:
        return false;
    }
  }

  switch (key) {
    case "Tab":
      editor.select({ row: anchor.row, column: anchor.column + (event.shiftKey ? -1 : 1) });
      return true;
    case "Enter":
      editor.select({ row: anchor.row + (event.shiftKey ? -1 : 1), column: anchor.column });
      return true;
    case "Home":
      editor.select({ row: focus.row, column: 0 }, event.shiftKey);
      return true;
    case "End":
      editor.select({ row: focus.row, column: columnCount - 1 }, event.shiftKey);
      return true;
    case "PageDown":
    case "PageUp":
      editor.select({ row: focus.row + (key === "PageDown" ? PAGE_ROWS : -PAGE_ROWS), column: focus.column }, event.shiftKey);
      return true;
    case "F2":
      editor.startEditing(null);
      return true;
    case "Delete":
      editor.clear();
      return true;
    case "Backspace":
      editor.startEditing("");
      return true;
    case "Escape":
      editor.select(anchor);
      return true;
    case " ":
      if (event.shiftKey) {
        editor.selectRange({ top: selection.top, bottom: selection.bottom, left: 0, right: columnCount - 1 });
        return true;
      }
      break;
  }

  // Any printable character starts typing over the cell.
  if (key.length === 1 && !event.altKey) {
    editor.startEditing(key);
    return true;
  }
  return false;
}

function cellsWithValue(cells: Cells, position: CellPosition, value: string): Cells {
  return cells.map((row, rowIndex) => (rowIndex === position.row ? row.map((cell, columnIndex) => (columnIndex === position.column ? value : cell)) : row));
}
