import * as React from 'react';
import { cx } from './icons';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** `primary`: the one main action on a screen. `secondary`: everything else. `danger`: destructive (outlined, always confirm). `ghost`: low-emphasis text action. */
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  /** `default` is 48px tall (gloved hands). `compact` (40px) only in dense desktop tables. `large` is 56px. */
  size?: 'default' | 'compact' | 'large';
  /** Optional leading icon (20px). */
  icon?: React.ReactNode;
  /** Stretch to the container width. */
  fullWidth?: boolean;
  /** Shows a spinner and blocks clicks. */
  loading?: boolean;
  children?: React.ReactNode;
}

/** A button. Use exactly one `primary` button per screen; label it with a verb ("Take out", "Add box"). */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'default', icon, fullWidth, loading, className, children, type = 'button', disabled, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx('lf-button', `lf-button--${variant}`, size !== 'default' && `lf-button--${size}`, fullWidth && 'lf-button--full', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className="lf-spinner" aria-hidden="true" /> : icon ? <span className="lf-button__icon">{icon}</span> : null}
      {children}
    </button>
  );
});
