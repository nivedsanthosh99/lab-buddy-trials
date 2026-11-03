import { useId, type ReactElement, cloneElement } from "react";

type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: ReactElement<Record<string, unknown>>;
};

/** A label, the control, and its hint or error, linked for screen readers. */
export function Field({ label, hint, error, optional, children }: FieldProps) {
  const controlId = useId();
  const messageId = `${controlId}-message`;
  const message = error || hint;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={controlId} className="text-sm font-semibold">
        {label}
        {optional && <span className="ml-1 font-normal text-ink-muted">(optional)</span>}
      </label>
      {cloneElement(children, {
        id: controlId,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": message ? messageId : undefined,
      })}
      {message && (
        <p id={messageId} className={error ? "text-sm text-danger" : "text-sm text-ink-muted"}>
          {error ? `⚠ ${error}` : hint}
        </p>
      )}
    </div>
  );
}
