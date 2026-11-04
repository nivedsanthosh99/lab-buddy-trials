import { EmptyState as LabFetchEmptyState } from "@labfetch/ui";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

type PageHeaderProps = {
  title: ReactNode;
  /** Plain-language line under the title. */
  subtitle?: ReactNode;
  /** IDs, temperatures and counts, shown in mono under the title (Stagewise sub-line). */
  meta?: ReactNode;
  actions?: ReactNode;
  /** A breadcrumb or "‹ Back to …" link shown above the title. */
  above?: ReactNode;
};

/** Every screen's header: title, mono sub-line, actions on the right, a divider below. */
export function PageHeader({ title, subtitle, meta, actions, above }: PageHeaderProps) {
  return (
    <div className="mb-5 border-b border-border pb-4">
      {above && <div className="mb-2 text-small text-muted-foreground">{above}</div>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-h2">{title}</h1>
          {subtitle && <div className="mt-1 text-muted-foreground">{subtitle}</div>}
          {meta && <div className="lf-mono mt-1 text-small text-muted-foreground">{meta}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Loading({ what = "Loading" }: { what?: string }) {
  return (
    <p role="status" className="flex items-center gap-2 p-6 text-muted-foreground">
      <Loader2 aria-hidden className="h-5 w-5 animate-spin" /> {what}…
    </p>
  );
}

/** The LabFetch empty state, with the Pop-up Box labrador: one sentence, at most one action. */
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <LabFetchEmptyState title={title} description={description} action={action} />;
}
