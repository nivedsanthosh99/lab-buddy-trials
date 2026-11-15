import type { ReactNode } from "react";

import type { LabelElement, LabelSampleRow } from "@/api/types";

import { ElementVisual } from "./element-visual";
import type { LabelSize } from "./geometry";

type LabelFaceProps = {
  size: LabelSize;
  elements: LabelElement[];
  row: LabelSampleRow;
  scale: number;
  /** The designer puts interactive elements here instead of plain ones. */
  children?: ReactNode;
  /** Writes "clear tail" on a wrap label's tail (in the designer, where it's big enough to read). */
  namesClearTail?: boolean;
};

/**
 * The label itself, at true proportion: white stock in its shape, a wrap
 * label's clear tail hatched, and the elements. Used by the designer,
 * the template thumbnails and the print preview, so they always agree.
 */
export function LabelFace({ size, elements, row, scale, children, namesClearTail = false }: LabelFaceProps) {
  const width = size.widthPx * scale;
  const height = size.heightPx * scale;
  const radius = size.shape === "circle" ? "50%" : size.shape === "rounded" || size.shape === "wrap" ? 1.5 * 3.78 * scale : 0;
  return (
    <div
      style={{ position: "relative", width, height, borderRadius: radius, background: "#fff", boxShadow: "0 0 0 1px rgb(0 0 0 / .18), 0 1px 3px rgb(0 0 0 / .12)", overflow: "hidden" }}
    >
      {size.printableWidthPx !== null && (
        <div
          aria-hidden
          title="Clear tail: it wraps over the print, so nothing can go here."
          style={{
            position: "absolute", top: 0, bottom: 0, left: size.printableWidthPx * scale, right: 0,
            background: "repeating-linear-gradient(135deg, rgb(0 0 0 / .06) 0 4px, transparent 4px 8px)",
            borderLeft: "1px dashed rgb(0 0 0 / .35)",
            display: "grid", placeItems: "center",
          }}
        >
          {namesClearTail && (
            <span style={{ fontSize: 11, color: "rgb(0 0 0 / .55)", background: "rgb(255 255 255 / .85)", padding: "1px 4px", borderRadius: 3, textAlign: "center", lineHeight: 1.2 }}>
              clear tail
              <br />
              (wraps over the print)
            </span>
          )}
        </div>
      )}
      {children ?? elements.map((element) => <ElementVisual key={element.id} element={element} row={row} scale={scale} />)}
    </div>
  );
}
