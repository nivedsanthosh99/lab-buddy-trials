/** Splits a formula like =SUM(A1:A3)*2 into tokens. */

export type Token =
  | { kind: "number"; value: number }
  | { kind: "text"; value: string }
  | { kind: "cell"; name: string }
  | { kind: "range"; from: string; to: string }
  | { kind: "function"; name: string }
  | { kind: "operator"; value: string }
  | { kind: "open" }
  | { kind: "close" }
  | { kind: "comma" };

export class FormulaError extends Error {
  /** The short code shown in the cell, as in Excel: #REF!, #DIV/0!, #VALUE!, #NAME?, #CYCLE! */
  constructor(readonly code: string, readonly explanation: string) {
    super(explanation);
  }
}

const CELL_PATTERN = /^\$?[A-Za-z]{1,3}\$?\d+/;
const NUMBER_PATTERN = /^\d+(\.\d+)?|^\.\d+/;
const NAME_PATTERN = /^[A-Za-z][A-Za-z0-9.]*/;
const TWO_CHARACTER_OPERATORS = ["<=", ">=", "<>"];
const ONE_CHARACTER_OPERATORS = "+-*/^&=<>%";

export function tokenize(formulaBody: string): Token[] {
  const tokens: Token[] = [];
  let rest = formulaBody;

  while (rest.length > 0) {
    if (/^\s/.test(rest)) {
      rest = rest.slice(1);
      continue;
    }
    const cell = CELL_PATTERN.exec(rest);
    if (cell && !/^[(A-Za-z]/.test(rest.slice(cell[0].length))) {
      const afterCell = rest.slice(cell[0].length);
      const rangeEnd = afterCell.startsWith(":") ? CELL_PATTERN.exec(afterCell.slice(1)) : null;
      if (rangeEnd) {
        tokens.push({ kind: "range", from: plainName(cell[0]), to: plainName(rangeEnd[0]) });
        rest = afterCell.slice(1 + rangeEnd[0].length);
      } else {
        tokens.push({ kind: "cell", name: plainName(cell[0]) });
        rest = afterCell;
      }
      continue;
    }
    const number = NUMBER_PATTERN.exec(rest);
    if (number) {
      tokens.push({ kind: "number", value: Number(number[0]) });
      rest = rest.slice(number[0].length);
      continue;
    }
    if (rest[0] === '"') {
      const { text, length } = readQuotedText(rest);
      tokens.push({ kind: "text", value: text });
      rest = rest.slice(length);
      continue;
    }
    const name = NAME_PATTERN.exec(rest);
    if (name) {
      const upperName = name[0].toUpperCase();
      if (upperName === "TRUE" || upperName === "FALSE") tokens.push({ kind: "number", value: upperName === "TRUE" ? 1 : 0 });
      else tokens.push({ kind: "function", name: upperName });
      rest = rest.slice(name[0].length);
      continue;
    }
    const twoCharacters = rest.slice(0, 2);
    if (TWO_CHARACTER_OPERATORS.includes(twoCharacters)) {
      tokens.push({ kind: "operator", value: twoCharacters });
      rest = rest.slice(2);
      continue;
    }
    const character = rest.charAt(0);
    if (ONE_CHARACTER_OPERATORS.includes(character)) tokens.push({ kind: "operator", value: character });
    else if (character === "(") tokens.push({ kind: "open" });
    else if (character === ")") tokens.push({ kind: "close" });
    else if (character === "," || character === ";") tokens.push({ kind: "comma" });
    else throw new FormulaError("#ERROR!", `“${character}” can't be used in a formula.`);
    rest = rest.slice(1);
  }
  return tokens;
}

/** "Text with ""quotes"" inside" → its text and how many characters it took. */
function readQuotedText(source: string): { text: string; length: number } {
  let text = "";
  let index = 1;
  while (index < source.length) {
    if (source[index] === '"') {
      if (source[index + 1] === '"') {
        text += '"';
        index += 2;
        continue;
      }
      return { text, length: index + 1 };
    }
    text += source[index];
    index += 1;
  }
  throw new FormulaError("#ERROR!", "A text in quotes is missing its closing quote.");
}

/** $A$1 → A1. The dollar signs only matter when copying a formula. */
function plainName(reference: string): string {
  return reference.replace(/\$/g, "").toUpperCase();
}
