/** Works out every cell of a sheet. Text that starts with "=" is a formula. */
import { columnIndexOf } from "../cell-address";
import { evaluateExpression, type CellLookUp } from "./evaluate";
import { parseFormula, type Expression } from "./parse";
import { FormulaError } from "./tokens";
import { asText, type SingleValue } from "./values";

export type ComputedCell = { text: string; error: FormulaError | null; isFormula: boolean };

export function isFormula(rawText: string): boolean {
  return rawText.length > 1 && rawText.startsWith("=");
}

const parsedFormulas = new Map<string, Expression | FormulaError>();

/** Parsing is cached, because the same formula is often filled down many rows. */
function parseCached(formula: string): Expression {
  let parsed = parsedFormulas.get(formula);
  if (!parsed) {
    try {
      parsed = parseFormula(formula.slice(1));
    } catch (error) {
      parsed = error instanceof FormulaError ? error : new FormulaError("#ERROR!", "This formula can't be read.");
    }
    if (parsedFormulas.size > 5000) parsedFormulas.clear();
    parsedFormulas.set(formula, parsed);
  }
  if (parsed instanceof FormulaError) throw parsed;
  return parsed;
}

function splitName(name: string): { row: number; column: number } {
  const match = /^([A-Z]+)(\d+)$/.exec(name);
  if (!match) throw new FormulaError("#REF!", `“${name}” isn't a cell.`);
  const [, letters = "", digits = ""] = match;
  return { column: columnIndexOf(letters), row: Number(digits) - 1 };
}

export function computeSheet(cells: string[][]): ComputedCell[][] {
  const results = new Map<string, SingleValue>();
  const inProgress = new Set<string>();
  const columnCount = Math.max(0, ...cells.map((row) => row.length));

  const valueAt = (row: number, column: number): SingleValue => {
    if (row < 0 || column < 0 || row >= cells.length || column >= columnCount) {
      throw new FormulaError("#REF!", "This refers to a cell outside the sheet.");
    }
    const rawText = cells[row]?.[column] ?? "";
    if (!isFormula(rawText)) return rawText;
    const key = `${row}:${column}`;
    if (results.has(key)) return results.get(key)!;
    if (inProgress.has(key)) throw new FormulaError("#CYCLE!", "This formula ends up referring to itself.");
    inProgress.add(key);
    try {
      const value = evaluateExpression(parseCached(rawText), lookUp);
      if (Array.isArray(value)) throw new FormulaError("#VALUE!", "A range can't be shown in one cell. Wrap it in SUM or similar.");
      results.set(key, value);
      return value;
    } finally {
      inProgress.delete(key);
    }
  };

  const lookUp: CellLookUp = {
    cell: (name) => {
      const { row, column } = splitName(name);
      return valueAt(row, column);
    },
    range: (from, to) => {
      const start = splitName(from);
      const end = splitName(to);
      const values: SingleValue[] = [];
      for (let row = Math.min(start.row, end.row); row <= Math.max(start.row, end.row); row += 1) {
        for (let column = Math.min(start.column, end.column); column <= Math.max(start.column, end.column); column += 1) {
          values.push(valueAt(row, column));
        }
      }
      return values;
    },
  };

  return cells.map((row, rowIndex) =>
    row.map((rawText, columnIndex) => {
      if (!isFormula(rawText)) return { text: rawText, error: null, isFormula: false };
      try {
        return { text: asText(valueAt(rowIndex, columnIndex)), error: null, isFormula: true };
      } catch (error) {
        const formulaError = error instanceof FormulaError ? error : new FormulaError("#ERROR!", "This formula can't be worked out.");
        return { text: formulaError.code, error: formulaError, isFormula: true };
      }
    }),
  );
}
