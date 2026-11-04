/**
 * Reads formula tokens into a tree, with Excel's order of operations:
 * comparisons, then &, then + and -, then * and /, then ^, then a leading minus, then %.
 */
import { FormulaError, tokenize, type Token } from "./tokens";

export type Expression =
  | { kind: "number"; value: number }
  | { kind: "text"; value: string }
  | { kind: "cell"; name: string }
  | { kind: "range"; from: string; to: string }
  | { kind: "call"; name: string; inputs: Expression[] }
  | { kind: "negate"; operand: Expression }
  | { kind: "percent"; operand: Expression }
  | { kind: "binary"; operator: string; left: Expression; right: Expression };

const OPERATOR_LEVELS = [["=", "<>", "<", ">", "<=", ">="], ["&"], ["+", "-"], ["*", "/"], ["^"]];

export function parseFormula(formulaBody: string): Expression {
  const reader = new TokenReader(tokenize(formulaBody));
  const expression = reader.readLevel(0);
  if (!reader.isAtEnd()) throw new FormulaError("#ERROR!", "This formula has something extra at the end.");
  return expression;
}

class TokenReader {
  private position = 0;

  constructor(private readonly tokens: Token[]) {}

  isAtEnd() {
    return this.position >= this.tokens.length;
  }

  private peek(): Token | undefined {
    return this.tokens[this.position];
  }

  private take(): Token {
    const token = this.tokens[this.position];
    if (!token) throw new FormulaError("#ERROR!", "This formula ends too early.");
    this.position += 1;
    return token;
  }

  /** Binary operators of one level, left to right, e.g. 1-2-3 = (1-2)-3. */
  readLevel(level: number): Expression {
    if (level >= OPERATOR_LEVELS.length) return this.readUnary();
    let left = this.readLevel(level + 1);
    for (;;) {
      const next = this.peek();
      if (next?.kind !== "operator" || !OPERATOR_LEVELS[level]?.includes(next.value)) return left;
      this.take();
      left = { kind: "binary", operator: next.value, left, right: this.readLevel(level + 1) };
    }
  }

  private readUnary(): Expression {
    const next = this.peek();
    if (next?.kind === "operator" && (next.value === "-" || next.value === "+")) {
      this.take();
      const operand = this.readUnary();
      return next.value === "-" ? { kind: "negate", operand } : operand;
    }
    let expression = this.readValue();
    while (this.peek()?.kind === "operator" && (this.peek() as { value: string }).value === "%") {
      this.take();
      expression = { kind: "percent", operand: expression };
    }
    return expression;
  }

  private readValue(): Expression {
    const token = this.take();
    switch (token.kind) {
      case "number":
        return { kind: "number", value: token.value };
      case "text":
        return { kind: "text", value: token.value };
      case "cell":
        return { kind: "cell", name: token.name };
      case "range":
        return { kind: "range", from: token.from, to: token.to };
      case "open": {
        const inside = this.readLevel(0);
        if (this.take().kind !== "close") throw new FormulaError("#ERROR!", "A bracket isn't closed.");
        return inside;
      }
      case "function":
        return this.readCall(token.name);
      default:
        throw new FormulaError("#ERROR!", "This formula has an operator in the wrong place.");
    }
  }

  private readCall(name: string): Expression {
    if (this.take().kind !== "open") throw new FormulaError("#NAME?", `“${name}” isn't a cell or a function.`);
    const inputs: Expression[] = [];
    if (this.peek()?.kind === "close") {
      this.take();
      return { kind: "call", name, inputs };
    }
    for (;;) {
      inputs.push(this.readLevel(0));
      const separator = this.take();
      if (separator.kind === "close") return { kind: "call", name, inputs };
      if (separator.kind !== "comma") throw new FormulaError("#ERROR!", `Separate the inputs of ${name} with commas.`);
    }
  }
}
