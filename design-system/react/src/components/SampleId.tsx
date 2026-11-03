import * as React from 'react';
import { cx } from './icons';

export interface SampleIdProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The short ID printed on the tube label, e.g. "LF-70Q1". */
  value: string;
  /** `tag` (default) is a tinted chip; `plain` is muted mono text. */
  appearance?: 'tag' | 'plain';
}

/** A sample's short ID in the mono font (slashed zero, distinct 1/l/I). Use wherever an ID is shown. */
export function SampleId({ value, appearance = 'tag', className, ...rest }: SampleIdProps) {
  return <span className={cx('lf-id', appearance === 'plain' && 'lf-id--plain', className)} {...rest}>{value}</span>;
}
