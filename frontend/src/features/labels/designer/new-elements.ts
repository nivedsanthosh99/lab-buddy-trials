import type { LabelElement, LabelElementKind } from "@/api/types";

import { mmToPx, usableWidth, type LabelSize } from "./geometry";

let elementCounter = 0;
export function newElementId() {
  elementCounter += 1;
  return `e${Date.now().toString(36)}${elementCounter}`;
}

/** A new element, placed near the top left in a free spot and sized for the label. */
export function makeElement(kind: LabelElementKind, size: LabelSize, existing: LabelElement[], field?: string): LabelElement {
  const width = usableWidth(size);
  const lowestBottom = existing.reduce((lowest, element) => Math.max(lowest, element.y + element.height), 0);
  const top = Math.min(lowestBottom + mmToPx(0.5), size.heightPx - mmToPx(3));
  const margin = mmToPx(1);
  const codeSide = Math.min(size.heightPx - 2 * margin, width / 2, mmToPx(15));
  const base = { id: newElementId(), kind, x: margin, y: Math.max(margin, top), font_size: 7, bold: false, mono: false, caps: false, align: "left" as const };

  if (kind === "qr" || kind === "datamatrix") {
    return { ...base, x: width - codeSide - margin, y: margin, width: codeSide, height: codeSide, code_value: kind === "qr" ? "link" : "short_id" };
  }
  if (kind === "barcode") {
    return { ...base, width: width - 2 * margin, height: Math.min(mmToPx(8), size.heightPx / 3), code_value: "short_id" };
  }
  if (kind === "divider") return { ...base, width: width - 2 * margin, height: 2 };
  return {
    ...base,
    field: kind === "field" ? field : undefined,
    text: kind === "text" ? "Text" : undefined,
    mono: field === "short_id" || field === "slot" || field === "lot" || field === "date" || field === "quantity",
    width: width - 2 * margin,
    height: mmToPx(3.5),
  };
}
