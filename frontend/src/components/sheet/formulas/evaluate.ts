/** Works out a parsed formula. Cell values come from the sheet through `lookUp`. */
import { SPREADSHEET_FUNCTIONS } from "./functions";
import type { Expression } from "./parse";
import { FormulaError } from "./tokens";
import { asBoolean, asNumber, asText, type FormulaValue, type SingleValue } from "./values";

export type CellLookUp = {
  cell: (name: string) => SingleValue;
  range: (from: string, to: string) => SingleValue[];
};

export function evaluateExpression(expression: Expression, lookUp: CellLookUp): FormulaValue {
  switch (expression.kind) {
    case "number":
    case "text":
      return expression.value;
    case "cell":
      return lookUp.cell(expression.name);
    case "range":
      return lookUp.range(expression.from, expression.to);
    case "negate":
      return -asNumber(evaluateExpression(expression.operand, lookUp));
    case "percent":
      return asNumber(evaluateExpression(expression.operand, lookUp)) / 100;
    case "binary":
      return applyOperator(expression.operator, evaluateExpression(expression.left, lookUp), evaluateExpression(expression.right, lookUp));
    case "call":
      return callFunction(expression, lookUp);
  }
}

function callFunction(expression: Extract<Expression, { kind: "call" }>, lookUp: CellLookUp): FormulaValue {
  if (expression.name === "IF") {
    const [condition, whenTrue, whenFalse] = expression.inputs;
    if (!condition || expression.inputs.length > 3) throw new FormulaError("#ERROR!", "IF takes a test, a value if true and a value if false.");
    const chosen = asBoolean(evaluateExpression(condition, lookUp)) ? whenTrue : whenFalse;
    return chosen ? evaluateExpression(chosen, lookUp) : false;
  }
  const spreadsheetFunction = SPREADSHEET_FUNCTIONS[expression.name];
  if (!spreadsheetFunction) throw new FormulaError("#NAME?", `There's no function called ${expression.name}.`);
  return spreadsheetFunction(expression.inputs.map((input) => evaluateExpression(input, lookUp)));
}

function applyOperator(operator: string, left: FormulaValue, right: FormulaValue): FormulaValue {
  switch (operator) {
    case "+": return asNumber(left) + asNumber(right);
    case "-": return asNumber(left) - asNumber(right);
    case "*": return asNumber(left) * asNumber(right);
    case "/": {
      const divisor = asNumber(right);
      if (divisor === 0) throw new FormulaError("#DIV/0!", "This divides by zero (or by an empty cell).");
      return asNumber(left) / divisor;
    }
    case "^": return asNumber(left) ** asNumber(right);
    case "&": return asText(left) + asText(right);
    default: return compare(operator, left, right);
  }
}

/** Numbers compare as numbers; anything else compares as text, ignoring case (like Excel). */
function compare(operator: string, left: FormulaValue, right: FormulaValue): boolean {
  const bothNumbers = isNumeric(left) && isNumeric(right);
  const [a, b] = bothNumbers ? [asNumber(left), asNumber(right)] : [asText(left).toLowerCase(), asText(right).toLowerCase()];
  switch (operator) {
    case "=": return a === b;
    case "<>": return a !== b;
    case "<": return a < b;
    case ">": return a > b;
    case "<=": return a <= b;
    default: return a >= b;
  }
}

function isNumeric(value: FormulaValue): boolean {
  if (typeof value === "number" || typeof value === "boolean") return true;
  return typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value));
}
