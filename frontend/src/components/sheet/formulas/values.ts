/** What a formula works with: numbers, text, TRUE/FALSE, and lists of cells from a range. */
import { FormulaError } from "./tokens";

export type SingleValue = number | string | boolean;
export type FormulaValue = SingleValue | SingleValue[];

export function asNumber(value: FormulaValue): number {
  if (Array.isArray(value)) throw new FormulaError("#VALUE!", "A range was used where one number is needed.");
  if (typeof value === "number") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  const trimmed = value.trim();
  if (trimmed === "") return 0;
  const number = Number(trimmed.replace(",", "."));
  if (Number.isNaN(number)) throw new FormulaError("#VALUE!", `“${value}” isn't a number.`);
  return number;
}

export function asText(value: FormulaValue): string {
  if (Array.isArray(value)) throw new FormulaError("#VALUE!", "A range was used where one value is needed.");
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number") return formatNumber(value);
  return value;
}

export function asBoolean(value: FormulaValue): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string" && /^(true|false)$/i.test(value.trim())) return value.trim().toUpperCase() === "TRUE";
  return asNumber(value) !== 0;
}

/** Rounds away floating-point noise: 0.1 + 0.2 shows as 0.3. */
export function formatNumber(number: number): string {
  if (!Number.isFinite(number)) throw new FormulaError("#NUM!", "The result is too large.");
  return String(Number(number.toPrecision(12)));
}

/** A cell typed as "12" counts as a number in SUM; words and empty cells don't. */
export function numbersIn(values: SingleValue[]): number[] {
  const numbers: number[] = [];
  for (const value of values) {
    if (typeof value === "number") numbers.push(value);
    else if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) numbers.push(Number(value));
  }
  return numbers;
}
