import { memo, type KeyboardEvent, type MouseEvent } from "react";

import { cn } from "@/lib/cn";

import type { ComputedCell } from "./formulas/compute-sheet";
import type { Editing } from "./use-sheet-editor";

export type SheetColumn = {
  key: string;
  label: string;
  /** Width in pixels. */
  width?: number;
  /** Suggestions shown while typing, e.g. item types or boxes. */
  options?: string[];
  placeholder?: string;
  mono?: boolean;
  readOnly?: boolean;
};

export type CellHandlers = {
  onCellMouseDown: (event: MouseEvent, row: number, column: number) => void;
  onCellMouseEnter: (row: number, column: number) => void;
  onCellDoubleClick: (row: number, column: number) => void;
  onFillHandleMouseDown: (event: MouseEvent) => void;
  onEditTextChange: (text: string) => void;
  onEditKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onEditBlur: () => void;
};

type SheetRowProps = {
  rowIndex: number;
  columns: SheetColumn[];
  rawRow: string[];
  computedRow: ComputedCell[];
  listIdPrefix: string;
  /** The selected columns in this row, or null when the row isn't selected. */
  selectedFrom: number | null;
  selectedTo: number | null;
  /** The column of the active cell when it is in this row, else -1. */
  activeColumn: number;
  /** The column that shows the fill handle when this row is the selection's last, else -1. */
  fillHandleColumn: number;
  /** Cells the fill handle is about to fill. */
  fillFrom: number | null;
  fillTo: number | null;
  editing: Editing | null;
  problems: string[] | undefined;
  rowHeader?: string;
  handlers: CellHandlers;
};

/** One row of the sheet. Memoised, so moving the selection only redraws the rows it touches. */
export const SheetRow = memo(function SheetRow(props: SheetRowProps) {
  const { rowIndex, columns, rawRow, computedRow, selectedFrom, selectedTo, activeColumn, fillHandleColumn, fillFrom, fillTo, editing, problems, rowHeader, handlers } = props;
  const hasProblems = !!problems?.length;

  return (
    <tr>
      <th
        scope="row"
        title={hasProblems ? problems!.join("\n") : undefined}
        className={cn(
          "sticky left-0 z-[1] min-w-12 truncate border-b border-r border-border bg-muted px-2 text-right font-normal lf-mono text-caption",
          hasProblems ? "text-[var(--lf-danger)]" : "text-muted-foreground",
          selectedFrom !== null && "bg-[color-mix(in_oklch,var(--lf-primary)_14%,var(--lf-surface-2,var(--lf-surface)))] text-foreground",
        )}
      >
        {hasProblems && <span aria-label="Has problems">⚠ </span>}
        {rowHeader ?? rowIndex + 1}
      </th>
      {columns.map((column, columnIndex) => {
        const isSelected = selectedFrom !== null && columnIndex >= selectedFrom && columnIndex <= (selectedTo ?? -1);
        const isActive = columnIndex === activeColumn;
        const isBeingFilled = fillFrom !== null && columnIndex >= fillFrom && columnIndex <= (fillTo ?? -1);
        const isEditingHere = editing?.row === rowIndex && editing.column === columnIndex;
        const computed = computedRow[columnIndex];
        return (
          <td
            key={column.key}
            role="gridcell"
            data-cell={`${rowIndex}:${columnIndex}`}
            aria-selected={isSelected}
            title={computed?.error ? `${computed.error.code} ${computed.error.explanation}` : computed?.isFormula ? rawRow[columnIndex] : undefined}
            onMouseDown={(event) => handlers.onCellMouseDown(event, rowIndex, columnIndex)}
            onMouseEnter={() => handlers.onCellMouseEnter(rowIndex, columnIndex)}
            onDoubleClick={() => handlers.onCellDoubleClick(rowIndex, columnIndex)}
            className={cn(
              "relative h-8 max-w-0 cursor-cell select-none whitespace-nowrap border-b border-r border-border px-2 text-small",
              column.mono && "lf-mono",
              column.readOnly && "bg-muted text-muted-foreground",
              isSelected && "bg-[color-mix(in_oklch,var(--lf-primary)_12%,transparent)]",
              isBeingFilled && "outline-dashed outline-1 -outline-offset-1 outline-[var(--lf-primary)]",
              isActive && "outline outline-2 -outline-offset-2 outline-[var(--lf-primary)]",
              computed?.error && "text-[var(--lf-danger)]",
            )}
          >
            {isEditingHere ? (
              <input
                ref={focusWithCaretAtEnd}
                aria-label={`${column.label}, row ${rowIndex + 1}`}
                list={column.options ? `${props.listIdPrefix}-${column.key}` : undefined}
                value={editing.text}
                placeholder={column.placeholder}
                onChange={(event) => handlers.onEditTextChange(event.target.value)}
                onKeyDown={handlers.onEditKeyDown}
                onBlur={handlers.onEditBlur}
                onMouseDown={(event) => event.stopPropagation()}
                className={cn("absolute inset-0 w-full bg-popover px-2 text-small outline outline-2 -outline-offset-2 outline-[var(--lf-primary)]", column.mono && "lf-mono")}
              />
            ) : (
              <span className="block truncate">
                {computed?.text || (column.placeholder && isActive ? <span className="italic text-muted-foreground opacity-60">{column.placeholder}</span> : null)}
              </span>
            )}
            {columnIndex === fillHandleColumn && !editing && (
              <span
                aria-hidden
                onMouseDown={handlers.onFillHandleMouseDown}
                className="absolute -bottom-[4px] -right-[4px] z-[2] h-2 w-2 cursor-crosshair border border-white bg-[var(--lf-primary)]"
              />
            )}
          </td>
        );
      })}
    </tr>
  );
});

/** Like autoFocus, but with the caret after the text, so typing carries on. */
function focusWithCaretAtEnd(input: HTMLInputElement | null) {
  if (!input || document.activeElement === input) return;
  input.focus({ preventScroll: true });
  input.setSelectionRange(input.value.length, input.value.length);
}
