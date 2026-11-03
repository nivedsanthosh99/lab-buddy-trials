import { EmptyState as LabFetchEmptyState } from "@labfetch/ui";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1>{title}</h1>
        {subtitle && <div className="mt-1 text-muted-foreground">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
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
