import { describe, expect, it } from "vitest";

import { clipboardTextToCells, cellsToClipboardText } from "../clipboard-text";
import { continueSeries } from "../fill-series";
import { deleteRows, fillDown, fillRight, fillWithSeries, insertRows, writeBlock } from "../sheet-operations";
import { jumpToDataEdge } from "../sheet-keys";

describe("fill series", () => {
  it("continues numbers, numbered names and dates", () => {
    expect(continueSeries(["1", "2"], 3, 1, 0)).toEqual(["3", "4", "5"]);
    expect(continueSeries(["10", "8"], 2, 1, 0)).toEqual(["6", "4"]);
    expect(continueSeries(["Tube 01"], 2, 1, 0)).toEqual(["Tube 02", "Tube 03"]);
    expect(continueSeries(["S-2", "S-4"], 1, 1, 0)).toEqual(["S-6"]);
    expect(continueSeries(["2026-12-31"], 1, 1, 0)).toEqual(["2027-01-01"]);
  });

  it("copies one number and repeats anything else", () => {
    expect(continueSeries(["7"], 2, 1, 0)).toEqual(["7", "7"]);
    expect(continueSeries(["a", "b"], 3, 1, 0)).toEqual(["a", "b", "a"]);
    expect(continueSeries(["1", "5", "6"], 2, 1, 0)).toEqual(["1", "5"]);
  });

  it("moves formulas along", () => {
    expect(continueSeries(["=A1*2"], 2, 1, 0)).toEqual(["=A2*2", "=A3*2"]);
    expect(continueSeries(["=A1"], 1, 0, 1)).toEqual(["=B1"]);
  });
});

describe("sheet operations", () => {
  const sheet = [["a", "=A1&1"], ["", ""], ["", ""]];

  it("fills down and right like Ctrl+D and Ctrl+R", () => {
    expect(fillDown(sheet, { top: 0, bottom: 2, left: 0, right: 1 })).toEqual([["a", "=A1&1"], ["a", "=A2&1"], ["a", "=A3&1"]]);
    expect(fillRight([["x", ""]], { top: 0, bottom: 0, left: 0, right: 1 })).toEqual([["x", "x"]]);
  });

  it("drags the fill handle up as well as down", () => {
    const numbers = [[""], [""], ["3"], ["4"]];
    expect(fillWithSeries(numbers, { top: 2, bottom: 3, left: 0, right: 0 }, { top: 0, bottom: 3, left: 0, right: 0 })).toEqual([["1"], ["2"], ["3"], ["4"]]);
  });

  it("pastes past the end only when rows may be added", () => {
    expect(writeBlock([["", ""]], 0, 1, [["x", "cut off"], ["y", ""]], 2, true)).toEqual([["", "x"], ["", "y"]]);
    expect(writeBlock([["", ""]], 0, 0, [["x"], ["y"]], 2, false)).toEqual([["x", ""]]);
  });

  it("inserts and deletes rows", () => {
    expect(insertRows([["a"], ["b"]], 1, 2, 1)).toEqual([["a"], [""], [""], ["b"]]);
    expect(deleteRows([["a"], ["b"], ["c"]], 0, 1)).toEqual([["c"]]);
  });
});

describe("clipboard text", () => {
  it("round-trips cells with tabs, quotes and line breaks", () => {
    const cells = [["plain", 'has "quotes"'], ["two\nlines", "tab\there"]];
    expect(clipboardTextToCells(cellsToClipboardText(cells))).toEqual(cells);
  });

  it("reads what Excel puts on the clipboard", () => {
    expect(clipboardTextToCells("a\tb\r\nc\td\r\n")).toEqual([["a", "b"], ["c", "d"]]);
  });
});

describe("Ctrl+arrow", () => {
  const sheet = [["a"], ["b"], [""], [""], ["c"]];
  it("jumps to the end of a block, then to the next filled cell", () => {
    expect(jumpToDataEdge(sheet, { row: 0, column: 0 }, 1, 0, 1)).toEqual({ row: 1, column: 0 });
    expect(jumpToDataEdge(sheet, { row: 1, column: 0 }, 1, 0, 1)).toEqual({ row: 4, column: 0 });
    expect(jumpToDataEdge(sheet, { row: 4, column: 0 }, 1, 0, 1)).toEqual({ row: 4, column: 0 });
  });
});
