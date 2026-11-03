import * as React from 'react';
import { cx } from './icons';
import { ART } from './art';

export interface LogoProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** `lockup` icon + "LabFetch" · `icon` icon only · `mono-black` for label printers · `mono-white` on dark photos. */
  variant?: 'lockup' | 'icon' | 'mono-black' | 'mono-white';
  /** Icon size in px. Minimum 16. Default 32. */
  size?: number;
}

/** The LabFetch mark (Lab in the Slot). Don't recolour or rotate it. */
export function Logo({ variant = 'lockup', size = 32, className, style, ...rest }: LogoProps) {
  const art = variant === 'mono-black' ? ART.monoBlack : variant === 'mono-white' ? ART.monoWhite : ART.icon;
  return (
    <span className={cx('lf-logo', className)} style={{ fontSize: Math.max(16, size * 0.62), ...style }} {...rest}>
      <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="LabFetch" dangerouslySetInnerHTML={{ __html: art }} />
      {variant === 'lockup' && <span>LabFetch</span>}
    </span>
  );
}
