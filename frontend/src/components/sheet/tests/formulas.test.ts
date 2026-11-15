import { describe, expect, it } from "vitest";

import { computeSheet } from "../formulas/compute-sheet";
import { shiftReferences } from "../formulas/shift-references";

/** The shown text of one formula, worked out on a small sheet. */
function result(formula: string, sheet: string[][] = [["2", "3", "pUC19"], ["4", "", "x"]]) {
  const cells = sheet.map((row) => [...row, ""]);
  cells[0]![3] = formula;
  return computeSheet(cells)[0]![3]!.text;
}

describe("formulas", () => {
  it("does arithmetic in Excel's order", () => {
    expect(result("=1+2*3")).toBe("7");
    expect(result("=(1+2)*3")).toBe("9");
    expect(result("=-2^2")).toBe("4");
    expect(result("=2^3^2")).toBe("64");
    expect(result("=0.1+0.2")).toBe("0.3");
    expect(result("=50%")).toBe("0.5");
  });

  it("reads cells and ranges", () => {
    expect(result("=A1*B1")).toBe("6");
    expect(result("=SUM(A1:B2)")).toBe("9");
    expect(result("=AVERAGE(A1:A2)")).toBe("3");
    expect(result("=MAX(A1:B2)-MIN(A1:B2)")).toBe("2");
    expect(result("=$A$1+$B1")).toBe("5");
    expect(result("=B2+1")).toBe("1");
  });

  it("joins and changes text", () => {
    expect(result('=C1&"-"&A1')).toBe("pUC19-2");
    expect(result('=UPPER(C1)&LOWER("AB")')).toBe("PUC19ab");
    expect(result('=CONCAT("a",A1:B1)')).toBe("a23");
    expect(result('=TEXTJOIN(", ",A1:C1)')).toBe("2, 3, pUC19");
    expect(result('=LEFT(C1,3)&RIGHT(C1,2)&LEN(C1)')).toBe("pUC195");
    expect(result('="say ""hi"""')).toBe('say "hi"');
  });

  it("compares and chooses", () => {
    expect(result('=IF(A1>1,"big","small")')).toBe("big");
    expect(result('=IF(C1="PUC19",1,0)')).toBe("1");
    expect(result("=AND(A1=2,B1<>2)")).toBe("TRUE");
    expect(result("=ROUND(2/3,2)")).toBe("0.67");
  });

  it("works with dates", () => {
    expect(result('=EDATE("2026-01-31",1)')).toBe("2026-02-28");
    expect(result("=TODAY()")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("shows Excel's error codes", () => {
    expect(result("=A1/0")).toBe("#DIV/0!");
    expect(result("=C1*2")).toBe("#VALUE!");
    expect(result("=NOPE(1)")).toBe("#NAME?");
    expect(result("=Z99")).toBe("#REF!");
    expect(result("=D1")).toBe("#CYCLE!");
    expect(result("=1+")).toBe("#ERROR!");
  });

  it("follows formulas that use other formulas", () => {
    const sheet = computeSheet([["1", "=A1+1", "=B1*10"]]);
    expect(sheet[0]!.map((cell) => cell.text)).toEqual(["1", "2", "20"]);
  });

  it("leaves text that isn't a formula alone", () => {
    expect(computeSheet([["=", "a=b", "12"]])[0]!.map((cell) => cell.text)).toEqual(["=", "a=b", "12"]);
  });
});

describe("moving references when copying", () => {
  it("moves relative references and keeps $ ones", () => {
    expect(shiftReferences("=A1*2", 1, 0)).toBe("=A2*2");
    expect(shiftReferences("=$A$1+B$1+$C1", 2, 1)).toBe("=$A$1+C$1+$C3");
    expect(shiftReferences("=SUM(A1:A3)", 0, 2)).toBe("=SUM(C1:C3)");
  });

  it("leaves text in quotes and function names alone", () => {
    expect(shiftReferences('="A1"&A1', 1, 0)).toBe('="A1"&A2');
    expect(shiftReferences("=LOG10(A1)", 1, 0)).toBe("=LOG10(A2)");
  });

  it("gives #REF! when a reference falls off the sheet", () => {
    expect(shiftReferences("=A1", -1, 0)).toBe("=#REF!");
  });
});
