import type { LabelElement } from "@/api/types";

import type { LabelSize } from "./geometry";

export type Guides = { vertical: number[]; horizontal: number[] };
const SNAP_DISTANCE_PX = 2;

/** Lines worth lining up with: other elements' edges and centres, and the label's centre. */
function candidateLines(others: LabelElement[], size: LabelSize) {
  const vertical = [size.widthPx / 2, ...others.flatMap((other) => [other.x, other.x + other.width / 2, other.x + other.width])];
  const horizontal = [size.heightPx / 2, ...others.flatMap((other) => [other.y, other.y + other.height / 2, other.y + other.height])];
  return { vertical, horizontal };
}

/** Moves the element onto a nearby line (if any) and returns the lines to draw while dragging. */
export function snapToGuides(moving: LabelElement, others: LabelElement[], size: LabelSize): { element: LabelElement; guides: Guides } {
  const lines = candidateLines(others, size);
  const guides: Guides = { vertical: [], horizontal: [] };
  let { x, y } = moving;

  const xPoints = [x, x + moving.width / 2, x + moving.width];
  for (const line of lines.vertical) {
    const nearest = xPoints.findIndex((point) => Math.abs(point - line) <= SNAP_DISTANCE_PX);
    if (nearest !== -1) {
      x += line - xPoints[nearest]!;
      guides.vertical.push(line);
      break;
    }
  }
  const yPoints = [y, y + moving.height / 2, y + moving.height];
  for (const line of lines.horizontal) {
    const nearest = yPoints.findIndex((point) => Math.abs(point - line) <= SNAP_DISTANCE_PX);
    if (nearest !== -1) {
      y += line - yPoints[nearest]!;
      guides.horizontal.push(line);
      break;
    }
  }
  return { element: { ...moving, x, y }, guides };
}
