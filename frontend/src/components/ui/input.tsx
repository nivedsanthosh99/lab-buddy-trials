import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

// The LabFetch field look (48 px tall, outlined, token colours) for plain controls.
const controlClass = "lf-field__input";

export function Input({ className, ...inputProps }: ComponentProps<"input">) {
  return <input className={cn(controlClass, className)} {...inputProps} />;
}

export function TextArea({ className, ...textAreaProps }: ComponentProps<"textarea">) {
  return <textarea className={cn(controlClass, "min-h-28 py-3", className)} {...textAreaProps} />;
}

export function Select({ className, ...selectProps }: ComponentProps<"select">) {
  return <select className={cn(controlClass, "pr-8", className)} {...selectProps} />;
}
