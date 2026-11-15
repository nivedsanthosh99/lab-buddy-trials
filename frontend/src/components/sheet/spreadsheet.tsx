import { ArrowDownToLine, ArrowUpToLine, Redo2, Trash2, Undo2 } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";

import { cellName, columnLetters, isInRange, rangeBetween, type CellRange } from "./cell-address";
import { cellsToClipboardText, clipboardTextToCells } from "./clipboard-text";
import { computeSheet, type ComputedCell } from "./formulas/compute-sheet";
import { ARROW_STEPS, handleSheetKey } from "./sheet-keys";
import type { Cells } from "./sheet-operations";
import { SheetRow, type CellHandlers, type SheetColumn } from "./sheet-row";
import { ShortcutHelp } from "./shortcut-help";
import { useSheetEditor } from "./use-sheet-editor";

export type { SheetColumn } from "./sheet-row";
export { computeSheet } from "./formulas/compute-sheet";

type SpreadsheetProps = {
  label: string;
  columns: SheetColumn[];
  cells: Cells;
  onCellsChange: (cells: Cells) => void;
  /** Problems the server found, by row index. The row number turns red. */
  rowProblems?: Record<number, string[]>;
  /** False when each row stands for something fixed, like a pending scan. */
  canChangeRows?: boolean;
  /** Replaces the row number, e.g. with the scanned code. */
  rowHeaders?: string[];
  onComputedChange?: (computed: ComputedCell[][]) => void;
};

const DEFAULT_COLUMN_WIDTH = 140;
const ROW_NUMBER_WIDTH = 48;
const ROW_LABEL_WIDTH = 150;

/**
 * A small spreadsheet for typing many items at once. It follows Excel:
 * arrow keys, Tab and Enter, F2 to edit, copy and paste with Excel or Google
 * Sheets, Ctrl+D and Ctrl+R to fill, a fill handle that continues series,
 * undo and redo, and formulas such as =A2&"-"&B2 or =SUM(C2:C9).
 */
export function Spreadsheet({ label, columns, cells, onCellsChange, rowProblems, canChangeRows = true, rowHeaders, onComputedChange }: SpreadsheetProps) {
  const listIdPrefix = useId();
  const gridElement = useRef<HTMLDivElement>(null);
  const columnCount = columns.length;
  const rowHeaderWidth = rowHeaders ? ROW_LABEL_WIDTH : ROW_NUMBER_WIDTH;
  const editor = useSheetEditor({ cells, columnCount, canChangeRows, onCellsChange });
  const { selection, anchor, focus, editing } = editor;

  const computed = useMemo(() => computeSheet(cells), [cells]);
  useEffect(() => onComputedChange?.(computed), [computed, onComputedChange]);

  // Mouse dragging: either selecting cells or pulling the fill handle.
  const [drag, setDrag] = useState<"selecting" | "filling" | null>(null);
  const [fillTarget, setFillTarget] = useState<CellRange | null>(null);

  const focusGrid = () => gridElement.current?.focus({ preventScroll: true });
  const latest = useRef({ editor, drag, fillTarget, cells, columns });
  latest.current = { editor, drag, fillTarget, cells, columns };

  // Stable handlers, so the memoised rows don't redraw on every change.
  const handlers = useMemo<CellHandlers>(() => ({
    onCellMouseDown: (event, row, column) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const { editor: current } = latest.current;
      if (current.editing) current.finishEditing();
      current.select({ row, column }, event.shiftKey);
      setDrag("selecting");
      focusGrid();
    },
    onCellMouseEnter: (row, column) => {
      const { editor: current, drag: currentDrag } = latest.current;
      if (currentDrag === "selecting") current.select({ row, column }, true);
      if (currentDrag === "filling") setFillTarget(fillTargetToward(current.selection, row, column));
    },
    onCellDoubleClick: (row, column) => {
      const { editor: current, columns: currentColumns } = latest.current;
      if (currentColumns[column]?.readOnly) return;
      current.select({ row, column });
      setTimeout(() => latest.current.editor.startEditing(null));
    },
    onFillHandleMouseDown: (event) => {
      event.preventDefault();
      event.stopPropagation();
      setDrag("filling");
      setFillTarget(null);
    },
    onEditTextChange: (text) => {
      const current = latest.current.editor;
      if (current.editing) current.setEditing({ ...current.editing, text });
    },
    onEditKeyDown: (event) => handleEditKey(event),
    onEditBlur: () => latest.current.editor.finishEditing(),
  }), []);

  // Finish a drag wherever the mouse is let go.
  useEffect(() => {
    if (!drag) return;
    const finishDrag = () => {
      const { fillTarget: target, editor: current } = latest.current;
      if (drag === "filling" && target) current.fillTo(target);
      setDrag(null);
      setFillTarget(null);
    };
    window.addEventListener("mouseup", finishDrag);
    return () => window.removeEventListener("mouseup", finishDrag);
  }, [drag]);

  // Copy, cut and paste use the real clipboard, so they work with Excel and Google Sheets.
  useEffect(() => {
    const isOurs = () => !latest.current.editor.editing && !!gridElement.current?.contains(document.activeElement);
    const onCopy = (event: ClipboardEvent, isCut: boolean) => {
      if (!isOurs()) return;
      event.preventDefault();
      event.clipboardData?.setData("text/plain", cellsToClipboardText(latest.current.editor.copySelection()));
      if (isCut) latest.current.editor.clear();
    };
    const copy = (event: ClipboardEvent) => onCopy(event, false);
    const cut = (event: ClipboardEvent) => onCopy(event, true);
    const paste = (event: ClipboardEvent) => {
      if (!isOurs()) return;
      event.preventDefault();
      latest.current.editor.paste(clipboardTextToCells(event.clipboardData?.getData("text/plain") ?? ""));
    };
    document.addEventListener("copy", copy);
    document.addEventListener("cut", cut);
    document.addEventListener("paste", paste);
    return () => {
      document.removeEventListener("copy", copy);
      document.removeEventListener("cut", cut);
      document.removeEventListener("paste", paste);
    };
  }, []);

  // Keep the active cell in view.
  useEffect(() => {
    gridElement.current?.querySelector(`[data-cell="${focus.row}:${focus.column}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [focus.row, focus.column]);

  function handleEditKey(event: KeyboardEvent<HTMLInputElement>) {
    const current = latest.current.editor;
    const editingNow = current.editing;
    if (!editingNow) return;
    const withCommand = event.ctrlKey || event.metaKey;
    const move = (rowStep: number, columnStep: number) => {
      event.preventDefault();
      current.finishEditing();
      current.select({ row: editingNow.row + rowStep, column: editingNow.column + columnStep });
      focusGrid();
    };
    if (event.key === "Enter" && withCommand) {
      event.preventDefault();
      current.finishEditing(true);
      focusGrid();
    } else if (event.key === "Enter") move(event.shiftKey ? -1 : 1, 0);
    else if (event.key === "Tab") move(0, event.shiftKey ? -1 : 1);
    else if (event.key === "Escape") {
      event.preventDefault();
      current.cancelEditing();
      focusGrid();
    } else if (editingNow.startedByTyping && event.key.startsWith("Arrow")) {
      const [rowStep, columnStep] = ARROW_STEPS[event.key] ?? [0, 0];
      move(rowStep, columnStep);
    }
  }

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (editing || event.target !== gridElement.current) return;
    if (columns[anchor.column]?.readOnly && event.key.length === 1 && !event.ctrlKey && !event.metaKey) return;
    if (handleSheetKey(event, editor, cells, columnCount, canChangeRows)) event.preventDefault();
  };

  const activeRaw = editing ? editing.text : (cells[anchor.row]?.[anchor.column] ?? "");
  const selectedRowCount = selection.bottom - selection.top + 1;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="lf-mono min-w-14 rounded-sm border border-border bg-muted px-2 py-1 text-center text-caption" aria-label="Active cell">
          {selection.top === selection.bottom && selection.left === selection.right ? cellName(anchor) : `${cellName({ row: selection.top, column: selection.left })}:${cellName({ row: selection.bottom, column: selection.right })}`}
        </span>
        <input
          aria-label="Cell contents (formula bar)"
          className="lf-mono h-8 min-w-48 flex-1 rounded-sm border border-input bg-popover px-2 text-small"
          value={activeRaw}
          readOnly={columns[anchor.column]?.readOnly}
          onFocus={() => { if (!editing) editor.startEditing(null); }}
          onChange={(event) => editor.setEditing({ row: anchor.row, column: anchor.column, text: event.target.value, startedByTyping: false })}
          onKeyDown={(event) => handleEditKey(event)}
          onBlur={() => editor.finishEditing()}
        />
        <div className="flex flex-wrap gap-1">
          <Button size="small" variant="ghost" aria-label="Undo (Ctrl+Z)" onClick={editor.undo}><Undo2 aria-hidden className="h-4 w-4" /></Button>
          <Button size="small" variant="ghost" aria-label="Redo (Ctrl+Y)" onClick={editor.redo}><Redo2 aria-hidden className="h-4 w-4" /></Button>
          {canChangeRows && (
            <>
              <Button size="small" variant="ghost" onClick={() => editor.insertRowsAtSelection("above")}><ArrowUpToLine aria-hidden className="h-4 w-4" /> Row above</Button>
              <Button size="small" variant="ghost" onClick={() => editor.insertRowsAtSelection("below")}><ArrowDownToLine aria-hidden className="h-4 w-4" /> Row below</Button>
              <Button size="small" variant="ghost" onClick={editor.deleteSelectedRows}><Trash2 aria-hidden className="h-4 w-4" /> Delete {selectedRowCount === 1 ? "row" : `${selectedRowCount} rows`}</Button>
            </>
          )}
          <ShortcutHelp canChangeRows={canChangeRows} />
        </div>
      </div>

      <div
        ref={gridElement}
        role="grid"
        data-tour="sheet-grid"
        aria-label={label}
        aria-rowcount={cells.length}
        aria-colcount={columnCount}
        tabIndex={0}
        onKeyDown={onGridKeyDown}
        className="max-h-[65vh] overflow-auto rounded-md border border-border bg-card outline-none focus-visible:ring-2 focus-visible:ring-[var(--lf-primary)]"
      >
        <table className="table-fixed border-separate border-spacing-0" style={{ width: rowHeaderWidth + columns.reduce((total, column) => total + (column.width ?? DEFAULT_COLUMN_WIDTH), 0) }}>
          <colgroup>
            <col style={{ width: rowHeaderWidth }} />
            {columns.map((column) => <col key={column.key} style={{ width: column.width ?? DEFAULT_COLUMN_WIDTH }} />)}
          </colgroup>
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-[3] border-b border-r border-border bg-muted" />
              {columns.map((column, columnIndex) => (
                <th
                  key={column.key}
                  scope="col"
                  onMouseDown={(event) => {
                    event.preventDefault();
                    editor.selectRange({ top: 0, bottom: cells.length - 1, left: columnIndex, right: columnIndex });
                    focusGrid();
                  }}
                  className="sticky top-0 z-[2] cursor-pointer truncate border-b border-r border-border bg-muted px-2 py-1.5 text-left text-caption font-bold"
                >
                  <span className="lf-mono mr-1.5 font-normal text-muted-foreground">{columnLetters(columnIndex)}</span>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cells.map((rawRow, rowIndex) => {
              const isRowSelected = rowIndex >= selection.top && rowIndex <= selection.bottom;
              const isRowBeingFilled = !!fillTarget && rowIndex >= fillTarget.top && rowIndex <= fillTarget.bottom;
              return (
                <SheetRow
                  key={rowIndex}
                  rowIndex={rowIndex}
                  columns={columns}
                  rawRow={rawRow}
                  computedRow={computed[rowIndex] ?? []}
                  listIdPrefix={listIdPrefix}
                  selectedFrom={isRowSelected ? selection.left : null}
                  selectedTo={isRowSelected ? selection.right : null}
                  activeColumn={rowIndex === anchor.row ? anchor.column : -1}
                  fillHandleColumn={rowIndex === selection.bottom ? selection.right : -1}
                  fillFrom={isRowBeingFilled ? fillTarget!.left : null}
                  fillTo={isRowBeingFilled ? fillTarget!.right : null}
                  editing={editing?.row === rowIndex ? editing : null}
                  problems={rowProblems?.[rowIndex]}
                  rowHeader={rowHeaders?.[rowIndex]}
                  handlers={handlers}
                />
              );
            })}
          </tbody>
        </table>
      </div>

      {columns.filter((column) => column.options?.length).map((column) => (
        <datalist key={column.key} id={`${listIdPrefix}-${column.key}`}>
          {column.options!.map((option) => <option key={option} value={option} />)}
        </datalist>
      ))}
    </div>
  );
}

/** The fill handle extends the selection along one direction only: whichever the mouse moved further. */
function fillTargetToward(selection: CellRange, row: number, column: number): CellRange | null {
  if (isInRange(selection, row, column)) return null;
  const rowsOutside = row > selection.bottom ? row - selection.bottom : row < selection.top ? selection.top - row : 0;
  const columnsOutside = column > selection.right ? column - selection.right : column < selection.left ? selection.left - column : 0;
  if (rowsOutside >= columnsOutside) {
    return rangeBetween({ row: row > selection.bottom ? selection.top : selection.bottom, column: selection.left }, { row, column: selection.right });
  }
  return rangeBetween({ row: selection.top, column: column > selection.right ? selection.left : selection.right }, { row: selection.bottom, column });
}

