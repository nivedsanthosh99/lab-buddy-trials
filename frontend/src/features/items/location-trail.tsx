import { Link } from "react-router";

import type { ItemDetail } from "@/api/types";

/** Freezer › Rack › Box › Slot as a row of steps, each one a link (Stagewise location trail). */
export function LocationTrail({ item }: { item: ItemDetail }) {
  const location = item.location;
  if (!location) return <p className="text-muted-foreground">No location yet. Use Move to put it in a box.</p>;
  const steps = location.breadcrumb.map((name, index) => ({ name, isLast: index === location.breadcrumb.length - 1 }));
  const boxLink = `/storage/${location.storage_node_id}${location.slot_name ? `?found=${encodeURIComponent(location.slot_name)}` : ""}`;
  return (
    <ol className="flex flex-wrap items-stretch gap-2">
      {steps.map((step, index) => (
        <li key={`${step.name}-${index}`} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden className="text-muted-foreground">›</span>}
          <span className="rounded-md border border-border bg-card px-3 py-2 text-small">
            {step.isLast ? <Link to={boxLink} className="font-bold">{step.name}</Link> : <span>{step.name}</span>}
          </span>
        </li>
      ))}
      {location.slot_name && (
        <li className="flex items-center gap-2">
          <span aria-hidden className="text-muted-foreground">›</span>
          <Link to={boxLink} className="lf-mono rounded-md px-3 py-2 text-small font-bold" style={{ background: "var(--lf-found)", color: "var(--lf-box)" }}>
            {location.slot_name}
          </Link>
        </li>
      )}
    </ol>
  );
}
