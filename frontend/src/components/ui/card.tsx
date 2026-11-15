import type { HTMLAttributes } from "react";

import { cn } from "@/lib/cn";

/** The LabFetch card. A saved thing has a solid border; a draft has a dashed one. */
export function Card({ className, draft = false, ...cardProps }: HTMLAttributes<HTMLDivElement> & { draft?: boolean }) {
  return <div className={cn("lf-card content-start", draft && "border-dashed border-input shadow-none", className)} {...cardProps} />;
}

export function CardTitle({ className, ...titleProps }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("lf-card__title", className)} {...titleProps} />;
}
