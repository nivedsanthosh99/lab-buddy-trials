import { useQuery } from "@tanstack/react-query";

import { labelsApi } from "@/api/labels";
import type { LabelElement } from "@/api/types";

import { printedCodeSideMm } from "./element-visual";

// What works in practice for a phone held 10–15 cm away with 2× zoom:
// squares of at least 0.33 mm, each at least 3 printer dots wide.
const COMFORTABLE_SQUARE_MM = 0.33;
const SMALLEST_SQUARE_MM = 0.25;
const FEWEST_DOTS = 3;

type Verdict = { tone: "fine" | "warning" | "danger"; message: string };

/** How big one square of this code prints on this printer, with advice when it's too small to scan well. */
export function CodeSizeAdvice({ element, value, printerDpi }: { element: LabelElement; value: string; printerDpi: number }) {
  const sideMm = printedCodeSideMm(element);
  const size = useQuery({
    queryKey: ["code-size", element.kind, value, sideMm, printerDpi],
    queryFn: () => labelsApi.codeSize(element.kind, value, sideMm, printerDpi),
    enabled: element.kind !== "barcode" && !!value,
    staleTime: Infinity,
  });
  if (element.kind === "barcode") {
    return <p className="text-caption text-muted-foreground">A barcode needs a barcode reader; phones read it poorly. Use a QR code or Data Matrix if you scan with a phone.</p>;
  }
  const { modules, module_mm: squareMm, dots_per_module: dots } = size.data ?? {};
  if (!modules || !squareMm || dots === null || dots === undefined) return null;

  const encodesLink = (element.code_value ?? (element.kind === "qr" ? "link" : "short_id")) === "link";
  const verdict = judge(squareMm, dots, element, encodesLink);
  return (
    <div className="flex flex-col gap-1 text-caption">
      <p className="lf-mono text-muted-foreground">
        {modules}×{modules} squares · {squareMm.toFixed(2)} mm each · {dots} {dots === 1 ? "dot" : "dots"} at {printerDpi} dpi
      </p>
      {verdict.tone === "fine" ? (
        <p className="text-muted-foreground">✓ {verdict.message}</p>
      ) : (
        <p className="rounded-sm px-2 py-1.5" style={{ background: `var(--lf-${verdict.tone}-bg)`, color: `var(--lf-${verdict.tone}-text)` }}>⚠ {verdict.message}</p>
      )}
    </div>
  );
}

function judge(squareMm: number, dots: number, element: LabelElement, encodesLink: boolean): Verdict {
  const tips: string[] = [];
  if (element.kind === "qr" && !encodesLink) {
    tips.push("Switch to Data Matrix: for a short ID it needs 16×16 squares instead of 23×23, so each prints much bigger.");
  } else if (element.kind === "qr" && encodesLink) {
    tips.push("Encode the short ID as Data Matrix instead: far fewer, bigger squares (only LabFetch's scanner opens it, not a plain camera app).");
  }
  tips.push("Make the code bigger if the label allows, or use a higher-resolution printer.");

  if (dots === 0 || squareMm < SMALLEST_SQUARE_MM) {
    return { tone: "danger", message: `Too small to print and scan reliably. ${tips[0]}` };
  }
  if (dots < FEWEST_DOTS || squareMm < COMFORTABLE_SQUARE_MM) {
    return { tone: "warning", message: `Small: scans with the phone 10–15 cm away and zoomed in, not reliably. ${tips[0]}` };
  }
  return { tone: "fine", message: "Big enough to print sharply and scan with a phone." };
}
