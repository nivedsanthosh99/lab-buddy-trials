/**
 * What the fill handle (or Ctrl+D / Ctrl+R) writes into new cells, following Excel:
 *   1, 2      → 3, 4, 5        (a number series continues its step)
 *   7         → 7, 7, 7        (one number is copied)
 *   Tube 01   → Tube 02, 03    (text ending in a number counts up, keeping zeros)
 *   2026-01-31 → 2026-02-01    (a date counts up by days)
 *   =A1*2     → =A2*2, =A3*2   (formulas move their references)
 *   a, b      → a, b, a        (anything else repeats)
 */
import { isFormula } from "./formulas/compute-sheet";
import { shiftReferences } from "./formulas/shift-references";

const NUMBER = /^-?\d+(\.\d+)?$/;
const TEXT_THEN_NUMBER = /^(.*?)(\d+)$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * `source` runs in the fill direction. Returns `count` new values. `stepRows` and
 * `stepColumns` say how far one step along the fill moves, for formula references.
 */
export function continueSeries(source: string[], count: number, stepRows: number, stepColumns: number): string[] {
  if (source.length === 0 || count <= 0) return [];
  // Formulas never count up; dates are checked before "text ending in a number".
  const hasFormula = source.some(isFormula);
  const continuation = hasFormula ? null : (numberSeries(source) ?? dateSeries(source) ?? numberedTextSeries(source));
  return Array.from({ length: count }, (_, newIndex) => {
    if (continuation) return continuation(newIndex);
    const sourceIndex = newIndex % source.length;
    const distance = source.length + newIndex - sourceIndex;
    const value = source[sourceIndex] ?? "";
    return isFormula(value) ? shiftReferences(value, distance * stepRows, distance * stepColumns) : value;
  });
}

/** The step between equally spaced numbers, or null if they aren't a series. */
function steadyStep(numbers: number[]): number | null {
  if (numbers.length < 2) return null;
  const [first = 0, second = 0] = numbers;
  const step = second - first;
  return numbers.every((number, index) => index === 0 || Math.abs(number - (numbers[index - 1] ?? 0) - step) < 1e-9) ? step : null;
}

function numberSeries(source: string[]): ((newIndex: number) => string) | null {
  if (source.length < 2 || !source.every((value) => NUMBER.test(value.trim()))) return null;
  const numbers = source.map(Number);
  const step = steadyStep(numbers);
  if (step === null) return null;
  const last = numbers.at(-1) ?? 0;
  return (newIndex) => String(Number((last + step * (newIndex + 1)).toPrecision(12)));
}

function numberedTextSeries(source: string[]): ((newIndex: number) => string) | null {
  const parts: { prefix: string; digits: string }[] = [];
  for (const value of source) {
    const match = TEXT_THEN_NUMBER.exec(value);
    if (!match || NUMBER.test(value)) return null;
    parts.push({ prefix: match[1] ?? "", digits: match[2] ?? "" });
  }
  const prefix = parts[0]?.prefix ?? "";
  if (prefix === "" || parts.some((part) => part.prefix !== prefix)) return null;
  const numbers = parts.map((part) => Number(part.digits));
  const step = source.length === 1 ? 1 : steadyStep(numbers);
  if (step === null) return null;
  const width = parts.at(-1)?.digits.length ?? 1;
  const last = numbers.at(-1) ?? 0;
  return (newIndex) => `${prefix}${String(Math.max(0, last + step * (newIndex + 1))).padStart(width, "0")}`;
}

function dateSeries(source: string[]): ((newIndex: number) => string) | null {
  if (!source.every((value) => ISO_DATE.test(value.trim()))) return null;
  const days = source.map((value) => Date.parse(`${value.trim()}T00:00:00Z`) / 86_400_000);
  if (days.some(Number.isNaN)) return null;
  const step = source.length === 1 ? 1 : steadyStep(days);
  if (step === null) return null;
  const last = days.at(-1) ?? 0;
  return (newIndex) => new Date((last + step * (newIndex + 1)) * 86_400_000).toISOString().slice(0, 10);
}
