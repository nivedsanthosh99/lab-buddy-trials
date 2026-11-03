import * as React from 'react';
import { cx } from './icons';

export interface LabFetchRootProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `auto` follows the device's light/dark setting. Default `auto`. */
  theme?: 'auto' | 'light' | 'dark';
  /** `high` switches to the high-contrast theme (7:1 text, 18px body, 56px targets). Default `standard`. */
  contrast?: 'standard' | 'high';
  children?: React.ReactNode;
}

/**
 * Root wrapper for every LabFetch screen. Applies the page background, text colour, fonts and the chosen theme.
 * Wrap your whole app (or any preview) in it once.
 */
export function LabFetchRoot({ theme = 'auto', contrast = 'standard', className, children, ...rest }: LabFetchRootProps) {
  return (
    <div
      className={cx('lf-root', className)}
      data-theme={theme === 'auto' ? undefined : theme}
      data-contrast={contrast === 'high' ? 'high' : 'normal'}
      {...rest}
    >
      {children}
    </div>
  );
}
