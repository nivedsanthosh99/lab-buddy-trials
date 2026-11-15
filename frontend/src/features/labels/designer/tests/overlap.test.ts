import { describe, expect, it } from "vitest";

import type { LabelElement } from "@/api/types";

import { blockingElement, moveWithoutOverlap, overlappingPairs, placeInFreeSpace } from "../overlap";

const box = (id: string, x: number, y: number, width: number, height: number, kind: LabelElement["kind"] = "text"): LabelElement => ({ id, kind, x, y, width, height });
const size = { widthPx: 200, heightPx: 100, shape: "rect" as const, printableWidthPx: null };

describe("overlaps", () => {
  it("lets elements touch but not share area", () => {
    expect(blockingElement(box("a", 0, 0, 50, 20), [box("b", 50, 0, 50, 20)])).toBeUndefined();
    expect(blockingElement(box("a", 0, 0, 51, 20), [box("b", 50, 0, 50, 20)])?.id).toBe("b");
    expect(overlappingPairs([box("a", 0, 0, 60, 20), box("b", 50, 10, 50, 20), box("c", 0, 50, 10, 10)]).length).toBe(1);
  });
});

describe("dragging", () => {
  const wall = box("wall", 100, 0, 20, 100);
  it("slides along an element instead of going onto it", () => {
    const lastFree = box("a", 60, 10, 40, 20);
    const result = moveWithoutOverlap(lastFree, box("a", 70, 30, 40, 20), [wall]);
    expect([result.x, result.y]).toEqual([60, 30]);
  });

  it("stays put when every way is blocked", () => {
    const lastFree = box("a", 60, 10, 40, 20);
    const ceiling = box("ceiling", 0, 30, 100, 10);
    expect(moveWithoutOverlap(lastFree, box("a", 70, 25, 40, 20), [wall, ceiling])).toBe(lastFree);
  });
});

describe("new elements", () => {
  it("go to free space, narrowing text to fit beside a code", () => {
    const code = box("code", 140, 0, 60, 60, "qr");
    const placed = placeInFreeSpace(box("new", 0, 0, 200, 14), [code], size)!;
    expect(blockingElement(placed, [code])).toBeUndefined();
    expect(placed.width).toBeLessThanOrEqual(140);
  });

  it("are refused when the label is full", () => {
    expect(placeInFreeSpace(box("new", 0, 0, 40, 40, "qr"), [box("all", 0, 0, 200, 100)], size)).toBeNull();
  });
});
