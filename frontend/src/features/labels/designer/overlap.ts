/**
 * Elements on a label never overlap. Touching edges is fine; sharing any area
 * is not. These helpers check for overlaps, slide a dragged element along
 * whatever is in its way, and find free space for new elements.
 */
import type { LabelElement } from "@/api/types";

import { clampToLabel, mmToPx, usableWidth, type LabelSize } from "./geometry";

// Less than this much shared area (in px) counts as touching, not overlapping.
const TOUCHING_TOLERANCE_PX = 0.5;
const SEARCH_STEP_PX = 2;
const SMALLEST_USEFUL_WIDTH_PX = mmToPx(6);

export function overlaps(first: LabelElement, second: LabelElement): boolean {
  const sharedWidth = Math.min(first.x + first.width, second.x + second.width) - Math.max(first.x, second.x);
  const sharedHeight = Math.min(first.y + first.height, second.y + second.height) - Math.max(first.y, second.y);
  return sharedWidth > TOUCHING_TOLERANCE_PX && sharedHeight > TOUCHING_TOLERANCE_PX;
}

/** The first other element this one would overlap, if any. */
export function blockingElement(element: LabelElement, others: LabelElement[]): LabelElement | undefined {
  return others.find((other) => other.id !== element.id && overlaps(element, other));
}

/** Pairs of elements that overlap, e.g. after keeping positions on a smaller label. */
export function overlappingPairs(elements: LabelElement[]): [LabelElement, LabelElement][] {
  const pairs: [LabelElement, LabelElement][] = [];
  elements.forEach((first, index) => {
    elements.slice(index + 1).forEach((second) => { if (overlaps(first, second)) pairs.push([first, second]); });
  });
  return pairs;
}

/**
 * Where a dragged element goes when the pointer asks for `wanted`: there if
 * it's free; otherwise sliding along the blocker (keeping just the horizontal
 * or just the vertical part of the move); otherwise it stays at `lastFree`.
 */
export function moveWithoutOverlap(lastFree: LabelElement, wanted: LabelElement, others: LabelElement[]): LabelElement {
  if (!blockingElement(wanted, others)) return wanted;
  const horizontalOnly = { ...wanted, y: lastFree.y };
  const verticalOnly = { ...wanted, x: lastFree.x };
  const horizontalIsFree = !blockingElement(horizontalOnly, others);
  const verticalIsFree = !blockingElement(verticalOnly, others);
  if (horizontalIsFree && verticalIsFree) {
    // Both work: follow the larger part of the move.
    return Math.abs(wanted.x - lastFree.x) >= Math.abs(wanted.y - lastFree.y) ? horizontalOnly : verticalOnly;
  }
  if (horizontalIsFree) return horizontalOnly;
  if (verticalIsFree) return verticalOnly;
  return lastFree;
}

/**
 * A free place for a new element, as near its suggested spot as possible,
 * reading top to bottom then left to right. Text and lines may get narrower
 * to fit beside something. Returns null when the label has no room.
 */
export function placeInFreeSpace(element: LabelElement, others: LabelElement[], size: LabelSize): LabelElement | null {
  const suggested = clampToLabel(element, size);
  if (!blockingElement(suggested, others)) return suggested;

  const canNarrow = element.kind === "field" || element.kind === "text" || element.kind === "divider" || element.kind === "barcode";
  const maximumX = usableWidth(size);
  for (let y = 0; y + element.height <= size.heightPx + 0.01; y += SEARCH_STEP_PX) {
    for (let x = 0; x < maximumX; x += SEARCH_STEP_PX) {
      const width = canNarrow ? widestFreeWidth({ ...element, x, y }, others, maximumX) : element.width;
      if (width < Math.min(element.width, SMALLEST_USEFUL_WIDTH_PX)) continue;
      const candidate = clampToLabel({ ...element, x, y, width: Math.min(width, element.width) }, size);
      if (!blockingElement(candidate, others)) return candidate;
    }
  }
  return null;
}

/** How wide an element starting at its x can be before it runs into something. */
function widestFreeWidth(element: LabelElement, others: LabelElement[], maximumX: number): number {
  let right = Math.min(maximumX, element.x + element.width);
  for (const other of others) {
    const sharesRows = Math.min(element.y + element.height, other.y + other.height) - Math.max(element.y, other.y) > TOUCHING_TOLERANCE_PX;
    if (!sharesRows) continue;
    if (other.x <= element.x + TOUCHING_TOLERANCE_PX && other.x + other.width > element.x + TOUCHING_TOLERANCE_PX) return 0;
    if (other.x > element.x) right = Math.min(right, other.x);
  }
  return right - element.x;
}
