/**
 * Label geometry. Elements are stored in pixels at 96 dpi (as in the
 * Stagewise designer and the PDF renderer), so screen, thumbnails and print
 * all use the same numbers.
 */
import type { LabelElement, LabelShape } from "@/api/types";

export const PIXELS_PER_MM = 96 / 25.4;
export const POINTS_TO_PIXELS = 96 / 72;
/** Anything within 1 mm of the edge may be cut off by the printer. */
export const SAFE_MARGIN_PX = 1 * PIXELS_PER_MM;

export type LabelSize = { widthPx: number; heightPx: number; shape: LabelShape; printableWidthPx: number | null };

export const mmToPx = (millimetres: number) => millimetres * PIXELS_PER_MM;
export const pxToMm = (pixels: number) => pixels / PIXELS_PER_MM;
export const formatMm = (pixels: number) => `${pxToMm(pixels).toFixed(1)} mm`;

export function labelSizeOf(template: { label_width_mm: string; label_height_mm: string; shape: LabelShape; printable_width_mm: string | null }): LabelSize {
  return {
    widthPx: mmToPx(Number(template.label_width_mm)),
    heightPx: mmToPx(Number(template.label_height_mm)),
    shape: template.shape,
    printableWidthPx: template.shape === "wrap" && template.printable_width_mm ? mmToPx(Number(template.printable_width_mm)) : null,
  };
}

/** The part of the label you can print on. On a wrap label, the clear tail is off limits. */
export function usableWidth(size: LabelSize) {
  return size.printableWidthPx ?? size.widthPx;
}

/** Keeps an element on the label (and off a wrap label's clear tail), on whole pixels. */
export function clampToLabel(element: LabelElement, size: LabelSize): LabelElement {
  const maximumWidth = usableWidth(size);
  const width = Math.round(Math.min(Math.max(element.width, 4), maximumWidth));
  const height = Math.round(Math.min(Math.max(element.height, element.kind === "divider" ? 1 : 4), size.heightPx) * 10) / 10;
  return {
    ...element,
    width,
    height,
    x: Math.round(Math.min(Math.max(element.x, 0), maximumWidth - width)),
    y: Math.round(Math.min(Math.max(element.y, 0), size.heightPx - height)),
  };
}

/** Reasons an element may not print well, shown in amber (never blocking). */
export function elementWarnings(element: LabelElement, size: LabelSize): string[] {
  const warnings: string[] = [];
  const right = element.x + element.width;
  const bottom = element.y + element.height;
  if (element.x < SAFE_MARGIN_PX || element.y < SAFE_MARGIN_PX || right > usableWidth(size) - SAFE_MARGIN_PX || bottom > size.heightPx - SAFE_MARGIN_PX) {
    warnings.push("Close to the edge: may be cut off by the printer.");
  }
  if (size.shape === "circle" && cornersOutsideCircle(element, size)) {
    warnings.push("Part of this is outside the round label.");
  }
  if (element.kind === "barcode" && pxToMm(element.width) < 15) {
    warnings.push("Barcodes need about 20 mm to scan reliably. Consider a Data Matrix.");
  }
  if ((element.kind === "field" || element.kind === "text") && (element.font_size ?? 7) < 4.5) {
    warnings.push("Text under 4.5 pt is hard to read at the freezer.");
  }
  return warnings;
}

function cornersOutsideCircle(element: LabelElement, size: LabelSize) {
  const radius = Math.min(size.widthPx, size.heightPx) / 2;
  const centreX = size.widthPx / 2;
  const centreY = size.heightPx / 2;
  const corners = [
    [element.x, element.y], [element.x + element.width, element.y],
    [element.x, element.y + element.height], [element.x + element.width, element.y + element.height],
  ];
  return corners.some(([cornerX, cornerY]) => Math.hypot(cornerX! - centreX, cornerY! - centreY) > radius + 0.5);
}

/** For a smaller stock: every element scaled to fit, text included. */
export function scaleElements(elements: LabelElement[], from: LabelSize, to: LabelSize): LabelElement[] {
  const factor = Math.min(usableWidth(to) / usableWidth(from), to.heightPx / from.heightPx);
  return elements.map((element) =>
    clampToLabel(
      {
        ...element,
        x: element.x * factor, y: element.y * factor, width: element.width * factor, height: element.height * factor,
        font_size: element.font_size ? Math.round(element.font_size * factor * 2) / 2 : element.font_size,
      },
      to,
    ),
  );
}

export function elementsOutside(elements: LabelElement[], size: LabelSize) {
  return elements.filter((element) => element.x + element.width > usableWidth(size) + 0.5 || element.y + element.height > size.heightPx + 0.5);
}

/** "51.00" → "51", "38.10" → "38.1", for showing sizes. */
export function tidyMm(value: string | number) {
  return String(Number(value));
}

export function countOf(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
