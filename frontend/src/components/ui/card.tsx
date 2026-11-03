import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

/** A saved thing has a solid border; a draft has a dashed one. */
export function Card({ className, draft = false, ...cardProps }: HTMLAttributes<HTMLDivElement> & { draft?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-card border bg-surface p-4",
        draft ? "border-dashed border-line-strong" : "border-line",
        className,
      )}
      {...cardProps}
    />
  );
}

export function CardTitle({ className, ...titleProps }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("mb-3 text-lg font-bold", className)} {...titleProps} />;
}
