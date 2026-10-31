import * as React from 'react';
import { cx, toneIcon, Tone } from './icons';

export interface StatusChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** `success` in stock / OK · `warning` low stock / expiring soon · `danger` expired / used up / problem · `info` shared, pending, neutral facts · `neutral` plain tag. */
  status: Tone | 'neutral';
  /** The word shown next to the icon. Always include it: colour is never the only signal. */
  children: React.ReactNode;
}

/** A status pill: icon + word + colour. Use for stock level, expiry and sample state. */
export function StatusChip({ status, children, className, ...rest }: StatusChipProps) {
  const Icon = status === 'neutral' ? null : toneIcon[status];
  return (
    <span className={cx('lf-chip', `lf-chip--${status}`, className)} {...rest}>
      {Icon && <Icon />}
      {children}
    </span>
  );
}
