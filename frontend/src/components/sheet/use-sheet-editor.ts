/** The sheet's selection, editing and undo history. Cells themselves belong to the parent. */
import { useCallback, useRef, useState } from "react";

import { rangeBetween, type CellPosition, type CellRange } from "./cell-address";
import * as operations from "./sheet-operations";
import type { Cells } from "./sheet-operations";

export type Editing = {
  row: number;
  column: number;
  text: string;
  /** Started by typing over the cell: arrow keys then finish the edit and move, as in Excel. */
  startedByTyping: boolean;
};

const HISTORY_LIMIT = 100;

type EditorOptions = {
  cells: Cells;
  columnCount: number;
  canChangeRows: boolean;
  onCellsChange: (cells: Cells) => void;
};

export function useSheetEditor({ cells, columnCount, canChangeRows, onCellsChange }: EditorOptions) {
  const [anchor, setAnchor] = useState<CellPosition>({ row: 0, column: 0 });
  const [focus, setFocus] = useState<CellPosition>({ row: 0, column: 0 });
  const [editing, setEditingState] = useState<Editing | null>(null);
  // Also kept in a ref, so a blur right after Enter can't save the same edit twice.
  const editingNow = useRef<Editing | null>(null);
  const setEditing = useCallback((next: Editing | null) => {
    editingNow.current = next;
    setEditingState(next);
  }, []);
  const undoStack = useRef<Cells[]>([]);
  const redoStack = useRef<Cells[]>([]);

  const rowCount = cells.length;
  const selection: CellRange = rangeBetween(anchor, focus);
  const lastRow = Math.max(0, rowCount - 1);
  const lastColumn = Math.max(0, columnCount - 1);

  const clamp = useCallback(
    (position: CellPosition): CellPosition => ({
      row: Math.min(Math.max(position.row, 0), lastRow),
      column: Math.min(Math.max(position.column, 0), lastColumn),
    }),
    [lastRow, lastColumn],
  );

  /** Every change goes through here, so it can be undone. */
  const change = useCallback(
    (next: Cells) => {
      undoStack.current = [...undoStack.current.slice(-HISTORY_LIMIT + 1), cells];
      redoStack.current = [];
      onCellsChange(next);
    },
    [cells, onCellsChange],
  );

  const select = useCallback(
    (position: CellPosition, extend = false) => {
      const target = clamp(position);
      if (!extend) setAnchor(target);
      setFocus(target);
    },
    [clamp],
  );

  const selectRange = useCallback((range: CellRange) => {
    setAnchor({ row: range.top, column: range.left });
    setFocus({ row: range.bottom, column: range.right });
  }, []);

  const undo = () => {
    const previous = undoStack.current.pop();
    if (!previous) return;
    redoStack.current.push(cells);
    onCellsChange(previous);
  };

  const redo = () => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(cells);
    onCellsChange(next);
  };

  const startEditing = (text: string | null) => {
    const current = cells[anchor.row]?.[anchor.column] ?? "";
    setEditing({ row: anchor.row, column: anchor.column, text: text ?? current, startedByTyping: text !== null });
  };

  /** Saves the text being edited. With `toWholeSelection` (Ctrl+Enter) every selected cell gets it. */
  const finishEditing = (toWholeSelection = false) => {
    const finished = editingNow.current;
    if (!finished) return;
    const { row, column, text } = finished;
    setEditing(null);
    if (toWholeSelection) {
      const block = operations.emptyRows(selection.bottom - selection.top + 1, selection.right - selection.left + 1).map((blockRow) => blockRow.map(() => text));
      change(operations.writeBlock(cells, selection.top, selection.left, block, columnCount, false));
    } else if ((cells[row]?.[column] ?? "") !== text) {
      change(operations.writeBlock(cells, row, column, [[text]], columnCount, false));
    }
  };

  const cancelEditing = () => setEditing(null);

  /** Pastes a block at the selection. One copied cell fills the whole selection, as in Excel. */
  const paste = (block: Cells) => {
    if (block.length === 0) return;
    const singleValue = block.length === 1 && block[0]?.length === 1 ? block[0][0] ?? "" : null;
    const fillsSelection = singleValue !== null && (selection.bottom > selection.top || selection.right > selection.left);
    const pasted = fillsSelection
      ? operations.emptyRows(selection.bottom - selection.top + 1, selection.right - selection.left + 1).map((row) => row.map(() => singleValue))
      : block;
    change(operations.writeBlock(cells, selection.top, selection.left, pasted, columnCount, canChangeRows));
    const height = pasted.length;
    const width = Math.max(...pasted.map((row) => row.length));
    setAnchor({ row: selection.top, column: selection.left });
    setFocus({
      row: Math.min(selection.top + height - 1, canChangeRows ? selection.top + height - 1 : lastRow),
      column: Math.min(selection.left + width - 1, lastColumn),
    });
  };

  const insertRowsAtSelection = (where: "above" | "below") => {
    if (!canChangeRows) return;
    const count = selection.bottom - selection.top + 1;
    const at = where === "above" ? selection.top : selection.bottom + 1;
    change(operations.insertRows(cells, at, count, columnCount));
    selectRange({ top: at, bottom: at + count - 1, left: 0, right: lastColumn });
  };

  const deleteSelectedRows = () => {
    if (!canChangeRows) return;
    const remaining = operations.deleteRows(cells, selection.top, selection.bottom);
    // A sheet always keeps at least one row to type in.
    change(remaining.length ? remaining : operations.emptyRows(1, columnCount));
    select({ row: Math.min(selection.top, Math.max(0, remaining.length - 1)), column: anchor.column });
  };

  return {
    anchor,
    focus,
    selection,
    editing,
    setEditing,
    select,
    selectRange,
    change,
    undo,
    redo,
    startEditing,
    finishEditing,
    cancelEditing,
    paste,
    insertRowsAtSelection,
    deleteSelectedRows,
    clear: () => change(operations.clearRange(cells, selection)),
    // With one row (or column) selected, Excel copies from the cell above (or to the left).
    fillDown: () => {
      const range = selection.top === selection.bottom && selection.top > 0 ? { ...selection, top: selection.top - 1 } : selection;
      change(operations.fillDown(cells, range));
    },
    fillRight: () => {
      const range = selection.left === selection.right && selection.left > 0 ? { ...selection, left: selection.left - 1 } : selection;
      change(operations.fillRight(cells, range));
    },
    fillTo: (target: CellRange) => {
      change(operations.fillWithSeries(cells, selection, target));
      selectRange(target);
    },
    copySelection: () => operations.readRange(cells, selection),
  };
}

export type SheetEditor = ReturnType<typeof useSheetEditor>;
