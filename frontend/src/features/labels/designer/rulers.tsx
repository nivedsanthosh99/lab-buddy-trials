import type { ReactNode } from "react";

import { PIXELS_PER_MM, type LabelSize } from "./geometry";

const RULER_THICKNESS = 18;

/** Millimetre rulers along the top and left edge, correct at every zoom. */
export function Rulers({ size, zoom, children }: { size: LabelSize; zoom: number; children: ReactNode }) {
  const widthMm = Math.floor(size.widthPx / PIXELS_PER_MM);
  const heightMm = Math.floor(size.heightPx / PIXELS_PER_MM);
  const step = zoom * PIXELS_PER_MM < 6 ? 5 : 1;
  const ticks = (count: number) => Array.from({ length: Math.floor(count / step) + 1 }, (_, index) => index * step);
  return (
    <div className="grid" style={{ gridTemplateColumns: `${RULER_THICKNESS}px auto`, gridTemplateRows: `${RULER_THICKNESS}px auto` }}>
      <span aria-hidden className="lf-mono self-end text-[9px] text-muted-foreground">mm</span>
      <div aria-hidden className="relative" style={{ width: size.widthPx * zoom }}>
        {ticks(widthMm).map((millimetre) => (
          <span key={millimetre} className="absolute bottom-0 border-l border-input" style={{ left: millimetre * PIXELS_PER_MM * zoom, height: millimetre % 10 === 0 ? 10 : millimetre % 5 === 0 ? 7 : 4 }}>
            {millimetre % 10 === 0 && <span className="lf-mono absolute -top-3 left-0.5 text-[9px] text-muted-foreground">{millimetre}</span>}
          </span>
        ))}
      </div>
      <div aria-hidden className="relative" style={{ height: size.heightPx * zoom }}>
        {ticks(heightMm).map((millimetre) => (
          <span key={millimetre} className="absolute right-0 border-t border-input" style={{ top: millimetre * PIXELS_PER_MM * zoom, width: millimetre % 10 === 0 ? 10 : millimetre % 5 === 0 ? 7 : 4 }}>
            {millimetre % 10 === 0 && <span className="lf-mono absolute left-0 top-0 text-[9px] text-muted-foreground">{millimetre}</span>}
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
