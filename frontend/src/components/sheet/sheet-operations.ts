/** Changes to a sheet's cells. Each returns a new grid and leaves the old one alone. */
import type { CellRange } from "./cell-address";
import { continueSeries } from "./fill-series";
import { isFormula } from "./formulas/compute-sheet";
import { shiftReferences } from "./formulas/shift-references";

export type Cells = string[][];

export function emptyRows(count: number, columnCount: number): Cells {
  return Array.from({ length: count }, () => Array.from({ length: columnCount }, () => ""));
}

function copyCells(cells: Cells): Cells {
  return cells.map((row) => [...row]);
}

export function cellAt(cells: Cells, row: number, column: number): string {
  return cells[row]?.[column] ?? "";
}

function setCell(cells: Cells, row: number, column: number, value: string) {
  const cellsRow = cells[row];
  if (cellsRow && column < cellsRow.length) cellsRow[column] = value;
}

/** Writes `block` with its top-left at (top, left), adding rows if needed when allowed. */
export function writeBlock(cells: Cells, top: number, left: number, block: Cells, columnCount: number, canAddRows: boolean): Cells {
  const next = copyCells(cells);
  block.forEach((blockRow, rowOffset) => {
    const rowIndex = top + rowOffset;
    if (rowIndex >= next.length) {
      if (!canAddRows) return;
      next.push(...emptyRows(rowIndex - next.length + 1, columnCount));
    }
    blockRow.forEach((value, columnOffset) => {
      const columnIndex = left + columnOffset;
      if (columnIndex < columnCount) setCell(next, rowIndex, columnIndex, value);
    });
  });
  return next;
}

export function clearRange(cells: Cells, range: CellRange): Cells {
  const next = copyCells(cells);
  for (let row = range.top; row <= range.bottom; row += 1) {
    for (let column = range.left; column <= range.right; column += 1) setCell(next, row, column, "");
  }
  return next;
}

export function readRange(cells: Cells, range: CellRange): Cells {
  return cells.slice(range.top, range.bottom + 1).map((row) => row.slice(range.left, range.right + 1));
}

/** Ctrl+D: the top row of the selection copied into the rest, formulas moved along. */
export function fillDown(cells: Cells, range: CellRange): Cells {
  const next = copyCells(cells);
  for (let column = range.left; column <= range.right; column += 1) {
    const source = cellAt(cells, range.top, column);
    for (let row = range.top + 1; row <= range.bottom; row += 1) {
      setCell(next, row, column, isFormula(source) ? shiftReferences(source, row - range.top, 0) : source);
    }
  }
  return next;
}

/** Ctrl+R: the left column of the selection copied to the right. */
export function fillRight(cells: Cells, range: CellRange): Cells {
  const next = copyCells(cells);
  for (let row = range.top; row <= range.bottom; row += 1) {
    const source = cellAt(cells, row, range.left);
    for (let column = range.left + 1; column <= range.right; column += 1) {
      setCell(next, row, column, isFormula(source) ? shiftReferences(source, 0, column - range.left) : source);
    }
  }
  return next;
}

/** The fill handle: the selection's pattern carried on into `target`, which contains it. */
export function fillWithSeries(cells: Cells, selection: CellRange, target: CellRange): Cells {
  const next = copyCells(cells);
  const goesDown = target.bottom > selection.bottom;
  const goesUp = target.top < selection.top;
  const goesRight = target.right > selection.right;
  const goesLeft = target.left < selection.left;

  if (goesDown || goesUp) {
    for (let column = selection.left; column <= selection.right; column += 1) {
      const source = cells.slice(selection.top, selection.bottom + 1).map((row) => row[column] ?? "");
      const ordered = goesUp ? [...source].reverse() : source;
      const count = goesDown ? target.bottom - selection.bottom : selection.top - target.top;
      continueSeries(ordered, count, goesUp ? -1 : 1, 0).forEach((value, index) => {
        setCell(next, goesDown ? selection.bottom + 1 + index : selection.top - 1 - index, column, value);
      });
    }
  } else if (goesRight || goesLeft) {
    for (let row = selection.top; row <= selection.bottom; row += 1) {
      const source = (cells[row] ?? []).slice(selection.left, selection.right + 1);
      const ordered = goesLeft ? [...source].reverse() : source;
      const count = goesRight ? target.right - selection.right : selection.left - target.left;
      continueSeries(ordered, count, 0, goesLeft ? -1 : 1).forEach((value, index) => {
        setCell(next, row, goesRight ? selection.right + 1 + index : selection.left - 1 - index, value);
      });
    }
  }
  return next;
}

/** Inserts empty rows before `rowIndex`. Formulas are not rewritten (kept simple on purpose). */
export function insertRows(cells: Cells, rowIndex: number, count: number, columnCount: number): Cells {
  return [...cells.slice(0, rowIndex), ...emptyRows(count, columnCount), ...cells.slice(rowIndex)];
}

export function deleteRows(cells: Cells, top: number, bottom: number): Cells {
  return [...cells.slice(0, top), ...cells.slice(bottom + 1)];
}
