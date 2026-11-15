import type { CSSProperties } from "react";

import { labelsApi } from "@/api/labels";
import type { LabelElement, LabelSampleRow } from "@/api/types";

import { PIXELS_PER_MM, POINTS_TO_PIXELS } from "./geometry";

// The PDF prints in Helvetica and Courier, so the designer shows those too.
const SANS = "Helvetica, Arial, sans-serif";
const MONO = "'Courier New', Courier, monospace";

export const PLACEHOLDER_ROW: LabelSampleRow = {
  item_id: 0,
  values: {
    name: "pLenti-GFP a7", short_id: "K7QM2XRP", slot: "C1", box: "Box 14", location: "Box 14 C1", owner: "A. Sharma",
    date: "2026-03-14", concentration: "50 ng/µL", quantity: "250 µL", type: "Plasmid", lot: "Lot 88412", expiry: "Exp 2027-03-01",
  },
  code_values: { link: "https://labfetch.example/q/K7QM2XRP", short_id: "K7QM2XRP" },
};

/** One element drawn at a scale (1 = 96 dpi), filled with a sample row's values. Black on white, as printed. */
export function ElementVisual({ element, row, scale }: { element: LabelElement; row: LabelSampleRow; scale: number }) {
  const box: CSSProperties = { position: "absolute", left: element.x * scale, top: element.y * scale, width: element.width * scale, height: element.height * scale };
  const fontSize = (element.font_size ?? 7) * POINTS_TO_PIXELS * scale;

  if (element.kind === "divider") {
    return <div style={{ ...box, display: "flex", alignItems: "center" }}><div style={{ width: "100%", borderTop: `${Math.max(1, 0.67 * scale)}px solid #000` }} /></div>;
  }

  if (element.kind === "field" || element.kind === "text") {
    const text = element.kind === "text" ? element.text ?? "" : row.values[element.field ?? ""] ?? "";
    return (
      <div
        style={{
          ...box, display: "flex", alignItems: "center", overflow: "hidden", whiteSpace: "nowrap", color: "#000", lineHeight: 1,
          justifyContent: element.align === "center" ? "center" : element.align === "right" ? "flex-end" : "flex-start",
          fontFamily: element.mono ? MONO : SANS, fontWeight: element.bold ? 700 : 400, fontSize,
          textTransform: element.caps ? "uppercase" : undefined,
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{text}</span>
      </div>
    );
  }

  const value = row.code_values[element.code_value ?? (element.kind === "qr" ? "link" : "short_id")];
  const captionSize = fontSize * 0.6;
  const captionSpace = element.show_code_text ? captionSize * 1.3 : 0;
  return (
    <div style={{ ...box, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <img
        src={labelsApi.codePictureUrl(element.kind, value, printedCodeSideMm(element))}
        alt=""
        draggable={false}
        style={{ width: "100%", height: `calc(100% - ${captionSpace}px)`, objectFit: element.kind === "barcode" ? "fill" : "contain" }}
      />
      {element.show_code_text && <span style={{ fontFamily: MONO, fontSize: captionSize, lineHeight: 1.3, color: "#000" }}>{row.code_values.short_id}</span>}
    </div>
  );
}

/** The printed size of a 2D code, in mm, matching the PDF (the caption under it takes some height). */
export function printedCodeSideMm(element: LabelElement): number {
  const captionPoints = element.show_code_text ? (element.font_size ?? 7) * 0.6 * 1.3 : 0;
  const sidePx = Math.min(element.width, element.height - captionPoints * POINTS_TO_PIXELS);
  return Math.round((sidePx / PIXELS_PER_MM) * 2) / 2;
}
