import * as React from 'react';
import { cx, toneIcon, Tone } from './icons';

export interface ToastProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: Tone;
  /** Short outcome, e.g. "Good find!" or "Moved to Box 7". */
  title: string;
  message?: string;
  /** Text button on the right, usually "Undo". */
  actionLabel?: string;
  onAction?: () => void;
}

/** A brief confirmation after an action. Offer Undo for anything that changes stock or location. */
export function Toast({ tone = 'success', title, message, actionLabel, onAction, className, ...rest }: ToastProps) {
  const Icon = toneIcon[tone];
  return (
    <div role="status" className={cx('lf-toast', `lf-toast--${tone}`, className)} {...rest}>
      <span className="lf-toast__icon"><Icon /></span>
      <div className="lf-toast__body">
        <div className="lf-toast__title">{title}</div>
        {message && <div className="lf-toast__msg">{message}</div>}
      </div>
      {actionLabel && <button type="button" className="lf-toast__action" onClick={onAction}>{actionLabel}</button>}
    </div>
  );
}
