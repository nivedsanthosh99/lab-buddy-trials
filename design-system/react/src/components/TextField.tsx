import * as React from 'react';
import { cx, SearchIcon, CrossIcon } from './icons';

export interface TextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Visible label above the field. Required: never rely on placeholder text alone. */
  label: string;
  /** Helper text under the field. */
  hint?: string;
  /** Error message. Replaces the hint and turns the border red. */
  error?: string;
  /** `search` adds a magnifier icon. */
  variant?: 'text' | 'search';
  /** Use the mono font, for IDs, lot numbers and concentrations. */
  mono?: boolean;
}

/** A labelled text input, 48px tall. Use `variant="search"` for the global sample search. */
export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, variant = 'text', mono, id, className, type, ...rest }, ref) {
  const auto = React.useId();
  const fid = id ?? `lf-field-${auto}`;
  const hintId = hint || error ? `${fid}-hint` : undefined;
  return (
    <div className={cx('lf-field', variant === 'search' && 'lf-field--with-icon', error && 'lf-field--error', className)}>
      <label className="lf-field__label" htmlFor={fid}>{label}</label>
      <div className="lf-field__control">
        {variant === 'search' && <span className="lf-field__icon"><SearchIcon /></span>}
        <input
          ref={ref}
          id={fid}
          type={type ?? (variant === 'search' ? 'search' : 'text')}
          className={cx('lf-field__input', mono && 'lf-field__input--mono')}
          aria-invalid={error ? true : undefined}
          aria-describedby={hintId}
          {...rest}
        />
      </div>
      {error ? (
        <span id={hintId} className="lf-field__error"><span style={{ width: 14, height: 14, display: 'inline-flex' }}><CrossIcon /></span>{error}</span>
      ) : hint ? (
        <span id={hintId} className="lf-field__hint">{hint}</span>
      ) : null}
    </div>
  );
});
