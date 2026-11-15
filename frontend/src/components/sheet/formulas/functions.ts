/** The spreadsheet functions people use most. IF is handled in evaluate.ts so only one branch runs. */
import { FormulaError } from "./tokens";
import { asBoolean, asNumber, asText, numbersIn, type FormulaValue, type SingleValue } from "./values";

type SpreadsheetFunction = (inputs: FormulaValue[]) => FormulaValue;

/** Ranges and single values together, as one list. */
function allValues(inputs: FormulaValue[]): SingleValue[] {
  return inputs.flatMap((input) => (Array.isArray(input) ? input : [input]));
}

/** One input; needInputs has already checked it is there. */
function nth(inputs: FormulaValue[], index: number): FormulaValue {
  return inputs[index] ?? "";
}

function needInputs(name: string, inputs: FormulaValue[], fewest: number, most = fewest) {
  if (inputs.length < fewest || inputs.length > most) {
    const expected = fewest === most ? `${fewest}` : `${fewest} to ${most}`;
    throw new FormulaError("#ERROR!", `${name} takes ${expected} inputs.`);
  }
}

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** EDATE("2026-01-31", 1) → "2026-02-28": a date some months later, as Excel does it. */
function addMonths(dateText: string, months: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText.trim());
  if (!match) throw new FormulaError("#VALUE!", `“${dateText}” isn't a date like 2026-12-31.`);
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const target = new Date(Date.UTC(year, month + months, 1));
  const lastDayOfMonth = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDayOfMonth));
  return target.toISOString().slice(0, 10);
}

export const SPREADSHEET_FUNCTIONS: Record<string, SpreadsheetFunction> = {
  SUM: (inputs) => numbersIn(allValues(inputs)).reduce((total, number) => total + number, 0),
  AVERAGE: (inputs) => {
    const numbers = numbersIn(allValues(inputs));
    if (numbers.length === 0) throw new FormulaError("#DIV/0!", "AVERAGE needs at least one number.");
    return numbers.reduce((total, number) => total + number, 0) / numbers.length;
  },
  MIN: (inputs) => (numbersIn(allValues(inputs)).length ? Math.min(...numbersIn(allValues(inputs))) : 0),
  MAX: (inputs) => (numbersIn(allValues(inputs)).length ? Math.max(...numbersIn(allValues(inputs))) : 0),
  COUNT: (inputs) => numbersIn(allValues(inputs)).length,
  COUNTA: (inputs) => allValues(inputs).filter((value) => value !== "").length,
  ROUND: (inputs) => {
    needInputs("ROUND", inputs, 1, 2);
    const places = inputs.length > 1 ? asNumber(nth(inputs, 1)) : 0;
    const factor = 10 ** places;
    return Math.round(asNumber(nth(inputs, 0)) * factor) / factor;
  },
  ABS: (inputs) => { needInputs("ABS", inputs, 1); return Math.abs(asNumber(nth(inputs, 0))); },
  AND: (inputs) => allValues(inputs).every(asBoolean),
  OR: (inputs) => allValues(inputs).some(asBoolean),
  NOT: (inputs) => { needInputs("NOT", inputs, 1); return !asBoolean(nth(inputs, 0)); },
  CONCAT: (inputs) => allValues(inputs).map(asText).join(""),
  CONCATENATE: (inputs) => allValues(inputs).map(asText).join(""),
  TEXTJOIN: (inputs) => {
    if (inputs.length < 2) throw new FormulaError("#ERROR!", "TEXTJOIN takes a separator, then the values.");
    // TEXTJOIN(separator, skip_empty, values…), or TEXTJOIN(separator, values) skipping empties.
    const separator = asText(nth(inputs, 0));
    const skipEmpty = inputs.length === 2 ? true : asBoolean(nth(inputs, 1));
    const values = inputs.slice(inputs.length === 2 ? 1 : 2);
    return allValues(values).map(asText).filter((text) => !skipEmpty || text !== "").join(separator);
  },
  UPPER: (inputs) => { needInputs("UPPER", inputs, 1); return asText(nth(inputs, 0)).toUpperCase(); },
  LOWER: (inputs) => { needInputs("LOWER", inputs, 1); return asText(nth(inputs, 0)).toLowerCase(); },
  TRIM: (inputs) => { needInputs("TRIM", inputs, 1); return asText(nth(inputs, 0)).trim().replace(/\s+/g, " "); },
  LEN: (inputs) => { needInputs("LEN", inputs, 1); return asText(nth(inputs, 0)).length; },
  LEFT: (inputs) => { needInputs("LEFT", inputs, 1, 2); return asText(nth(inputs, 0)).slice(0, inputs.length > 1 ? asNumber(nth(inputs, 1)) : 1); },
  RIGHT: (inputs) => {
    needInputs("RIGHT", inputs, 1, 2);
    const count = inputs.length > 1 ? asNumber(nth(inputs, 1)) : 1;
    return count <= 0 ? "" : asText(nth(inputs, 0)).slice(-count);
  },
  MID: (inputs) => {
    needInputs("MID", inputs, 3);
    const start = asNumber(nth(inputs, 1)) - 1;
    return asText(nth(inputs, 0)).slice(start, start + asNumber(nth(inputs, 2)));
  },
  TODAY: (inputs) => { needInputs("TODAY", inputs, 0); return todayIso(); },
  EDATE: (inputs) => { needInputs("EDATE", inputs, 2); return addMonths(asText(nth(inputs, 0)), Math.trunc(asNumber(nth(inputs, 1)))); },
};

export const FUNCTION_NAMES = ["IF", ...Object.keys(SPREADSHEET_FUNCTIONS)];
