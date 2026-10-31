import * as React from 'react';
import { cx } from './icons';

export interface PrintLabelProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Short ID, printed large in mono. */
  sampleId: string;
  /** Name as the user typed it. */
  name: string;
  /** One line of extras, e.g. "50 ng/µL · NK · 2026-10-31". */
  details?: string;
  /** `cryo` tube label or larger `box` label. */
  size?: 'cryo' | 'box';
  /** A real QR code element from your QR library. If omitted a placeholder pattern derived from the ID is drawn. */
  qr?: React.ReactNode;
}

function placeholderQr(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const n = 21, cells: React.ReactNode[] = [];
  const finder = (x: number, y: number) => x < 7 && y < 7 || x >= n - 7 && y < 7 || x < 7 && y >= n - 7;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let on: boolean;
    if (finder(x, y)) { const fx = x >= n - 7 ? x - (n - 7) : x, fy = y >= n - 7 ? y - (n - 7) : y; on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4); }
    else { h = Math.imul(h ^ (x * 31 + y), 16777619); on = ((h >>> 13) & 1) === 1; }
    if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
  }
  return <svg className="lf-label__qr" viewBox={`-1 -1 ${n + 2} ${n + 2}`} shapeRendering="crispEdges" fill="#000" aria-hidden="true">{cells}</svg>;
}

/** What gets printed on a tube or box. Always black on white, because label printers can't print colour. */
export function PrintLabel({ sampleId, name, details, size = 'cryo', qr, className, ...rest }: PrintLabelProps) {
  return (
    <div className={cx('lf-label', `lf-label--${size}`, className)} {...rest}>
      <div>
        <div className="lf-label__id">{sampleId}</div>
        <div className="lf-label__name">{name}</div>
        {details && <div className="lf-label__details">{details}</div>}
      </div>
      {qr ?? placeholderQr(sampleId)}
    </div>
  );
}
