import { Link } from "react-router";

import type { ActivityEntry } from "@/api/types";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";

/** Dot colour by kind of action: green adds, purple moves, amber takes, red disposals. */
function dotColour(kind: string) {
  if (kind.includes("created") || kind.includes("restored") || kind.includes("brought_back")) return "var(--lf-success)";
  if (kind.includes("moved")) return "var(--lf-primary)";
  if (kind.includes("taken") || kind.includes("used")) return "var(--lf-warning)";
  if (kind.includes("disposed") || kind.includes("trashed")) return "var(--lf-danger)";
  return "var(--lf-outline)";
}

export function relativeTime(isoDate: string) {
  const minutes = Math.round((Date.now() - new Date(isoDate).getTime()) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

export function RecentActivity({ entries, canSeeAuditLog }: { entries: ActivityEntry[]; canSeeAuditLog: boolean }) {
  return (
    <Card className="!gap-2">
      <h2 className="text-h3">Recent activity</h2>
      {entries.length === 0 && <p className="text-small text-muted-foreground">Nothing has happened yet.</p>}
      <ul className="-mx-2">
        {entries.map((entry) => (
          <li key={entry.id}>
            <Link to={`/items/${entry.item}`} className="flex items-start gap-3 rounded-md px-2 py-2 hover:bg-muted">
              <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: dotColour(entry.kind) }} />
              <span className="min-w-0 flex-1">
                <span className="block text-small"><strong>{entry.actor_name ?? "LabFetch"}</strong> · {entry.summary}</span>
                <span className="block truncate text-caption text-muted-foreground">{entry.item_name} · <span className="lf-mono">{entry.item_short_id}</span></span>
              </span>
              <span className="lf-mono shrink-0 text-caption text-muted-foreground" title={formatDateTime(entry.created_at)}>{relativeTime(entry.created_at)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {canSeeAuditLog && <Link to="/admin/audit-log" className="text-right text-small">View all ›</Link>}
    </Card>
  );
}
