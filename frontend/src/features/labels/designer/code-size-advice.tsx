import { useQuery } from "@tanstack/react-query";

import { labelsApi } from "@/api/labels";
import type { LabelElement } from "@/api/types";

import { printedCodeSideMm } from "./element-visual";

// Below about 0.33 mm per square, phone cameras struggle, and printers smear them.
const COMFORTABLE_SQUARE_MM = 0.33;
const SMALLEST_SQUARE_MM = 0.25;

/** How big one square of this code prints, with advice when it's too small to scan well. */
export function CodeSizeAdvice({ element, value }: { element: LabelElement; value: string }) {
  const sideMm = printedCodeSideMm(element);
  const size = useQuery({
    queryKey: ["code-size", element.kind, value, sideMm],
    queryFn: () => labelsApi.codeSize(element.kind, value, sideMm),
    enabled: element.kind !== "barcode" && !!value,
    staleTime: Infinity,
  });
  if (element.kind === "barcode") {
    return <p className="text-caption text-muted-foreground">A barcode needs a barcode reader; phones read it poorly. Use a QR code if you scan with a phone.</p>;
  }
  const squareMm = size.data?.module_mm;
  if (!size.data?.modules || !squareMm) return null;

  const isLinkCode = (element.code_value ?? (element.kind === "qr" ? "link" : "short_id")) === "link";
  const tone = squareMm < SMALLEST_SQUARE_MM ? "danger" : squareMm < COMFORTABLE_SQUARE_MM ? "warning" : "fine";
  return (
    <div className="flex flex-col gap-1 text-caption">
      <p className="lf-mono text-muted-foreground">
        {size.data.modules}×{size.data.modules} squares · {squareMm.toFixed(2)} mm each · {sideMm} mm across
      </p>
      {tone !== "fine" && (
        <p className="rounded-sm px-2 py-1.5" style={{ background: `var(--lf-${tone}-bg)`, color: `var(--lf-${tone}-text)` }}>
          {tone === "danger" ? "⚠ Too small to scan reliably." : "⚠ Small: scans with the phone held close."}{" "}
          {isLinkCode && element.kind === "qr"
            ? "Encode the short ID instead of the link: the code gets far fewer, bigger squares (LabFetch's scanner reads it; a plain phone camera app won't open it)."
            : "Make the code bigger if the label allows."}
        </p>
      )}
    </div>
  );
}
