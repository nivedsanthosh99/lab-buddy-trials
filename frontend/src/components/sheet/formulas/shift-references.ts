/**
 * Moves the cell references in a formula, as Excel does when you copy or fill it:
 * =A1*2 filled one row down becomes =A2*2. A $ keeps that part fixed: =$A$1 stays.
 */
import { columnIndexOf, columnLetters } from "../cell-address";

const REFERENCE = /(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![A-Za-z0-9(])/g;

export function shiftReferences(formula: string, rowOffset: number, columnOffset: number): string {
  if (!formula.startsWith("=") || (rowOffset === 0 && columnOffset === 0)) return formula;
  // Text in "quotes" is left alone: split on quotes, change only the parts outside them.
  return formula
    .split(/("(?:[^"]|"")*")/)
    .map((part, index) => (index % 2 === 1 ? part : shiftOutsideQuotes(part, rowOffset, columnOffset)))
    .join("");
}

function shiftOutsideQuotes(part: string, rowOffset: number, columnOffset: number): string {
  return part.replace(REFERENCE, (whole, columnLock: string, letters: string, rowLock: string, digits: string, offset: number) => {
    // Part of a longer name, like the "OG10" in LOG10.
    if (offset > 0 && /[A-Za-z0-9_]/.test(part.charAt(offset - 1))) return whole;
    const column = columnLock ? columnIndexOf(letters) : columnIndexOf(letters) + columnOffset;
    const row = rowLock ? Number(digits) : Number(digits) + rowOffset;
    if (column < 0 || row < 1) return "#REF!";
    return `${columnLock}${columnLetters(column)}${rowLock}${row}`;
  });
}
