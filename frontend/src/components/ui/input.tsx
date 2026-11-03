import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

const controlStyles =
  "w-full rounded-control border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted aria-[invalid=true]:border-danger";

export function Input({ className, ...inputProps }: ComponentProps<"input">) {
  return <input className={cn(controlStyles, "h-10", className)} {...inputProps} />;
}

export function TextArea({ className, ...textAreaProps }: ComponentProps<"textarea">) {
  return <textarea className={cn(controlStyles, "min-h-24 py-2", className)} {...textAreaProps} />;
}

export function Select({ className, ...selectProps }: ComponentProps<"select">) {
  return <select className={cn(controlStyles, "h-10", className)} {...selectProps} />;
}
