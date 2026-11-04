/** Spreadsheet addresses: column letters (A, B … Z, AA) and A1-style cell names. */

export type CellPosition = { row: number; column: number };

export function columnLetters(columnIndex: number): string {
  let letters = "";
  let remaining = columnIndex + 1;
  while (remaining > 0) {
    const letterIndex = (remaining - 1) % 26;
    letters = String.fromCharCode(65 + letterIndex) + letters;
    remaining = Math.floor((remaining - 1) / 26);
  }
  return letters;
}

export function columnIndexOf(letters: string): number {
  let index = 0;
  for (const letter of letters.toUpperCase()) index = index * 26 + (letter.charCodeAt(0) - 64);
  return index - 1;
}

export function cellName({ row, column }: CellPosition): string {
  return `${columnLetters(column)}${row + 1}`;
}

/** A rectangle of cells, from its top-left to its bottom-right corner. */
export type CellRange = { top: number; left: number; bottom: number; right: number };

export function rangeBetween(first: CellPosition, second: CellPosition): CellRange {
  return {
    top: Math.min(first.row, second.row),
    bottom: Math.max(first.row, second.row),
    left: Math.min(first.column, second.column),
    right: Math.max(first.column, second.column),
  };
}

export function isInRange(range: CellRange, row: number, column: number): boolean {
  return row >= range.top && row <= range.bottom && column >= range.left && column <= range.right;
}
