import { cloneElement, useId, type ReactElement } from "react";

import { cn } from "@/lib/cn";

type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: ReactElement<Record<string, unknown>>;
};

/** A label, the control, and its hint or error, linked for screen readers. Uses the LabFetch field styles. */
export function Field({ label, hint, error, optional, children }: FieldProps) {
  const controlId = useId();
  const messageId = `${controlId}-message`;
  return (
    <div className={cn("lf-field", error && "lf-field--error")}>
      <label htmlFor={controlId} className="lf-field__label">
        {label}
        {optional && <span className="ml-1 font-normal text-muted-foreground">(optional)</span>}
      </label>
      {cloneElement(children, {
        id: controlId,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? messageId : undefined,
      })}
      {error ? (
        <span id={messageId} className="lf-field__error">⚠ {error}</span>
      ) : hint ? (
        <span id={messageId} className="lf-field__hint">{hint}</span>
      ) : null}
    </div>
  );
}
