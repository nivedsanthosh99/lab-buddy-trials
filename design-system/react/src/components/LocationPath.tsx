import * as React from 'react';
import { cx } from './icons';

export interface LocationPathProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Path from storage unit to slot, e.g. ["−80 #2", "Rack B", "Box 4", "B4"]. The last segment is emphasised. */
  segments: string[];
}

/** Where something is stored: freezer › rack › box › slot, in the mono font. */
export function LocationPath({ segments, className, ...rest }: LocationPathProps) {
  return (
    <span className={cx('lf-path', className)} aria-label={`Location: ${segments.join(', ')}`} {...rest}>
      {segments.map((s, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="lf-path__sep" aria-hidden="true">›</span>}
          <span className={i === segments.length - 1 ? 'lf-path__last' : undefined}>{s}</span>
        </React.Fragment>
      ))}
    </span>
  );
}
