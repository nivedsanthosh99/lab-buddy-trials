import { useQuery } from "@tanstack/react-query";
import * as Popover from "@radix-ui/react-popover";
import { Bell, ChevronRight } from "lucide-react";
import { Link } from "react-router";

import { dashboardApi } from "@/api/dashboard";

type Alert = { glyph: string; tone: string; title: string; detail: string; to: string };

/** The bell: open alerts, each one a working link (never decoration). */
export function AlertsMenu() {
  const summary = useQuery({ queryKey: ["dashboard"], queryFn: dashboardApi.summary, refetchInterval: 120_000 });
  const stats = summary.data?.stats;
  const alerts: Alert[] = [];
  if (stats?.expiring) {
    alerts.push({ glyph: "◷", tone: "var(--lf-warning)", title: `${stats.expiring} expiring or expired`, detail: `within ${summary.data?.expiry_warning_days} days`, to: "/search?flag=expiring&status=in_storage_or_taken_out" });
  }
  if (stats?.low_on_stock) {
    alerts.push({ glyph: "◑", tone: "var(--lf-warning)", title: `${stats.low_on_stock} below their low-stock level`, detail: "reorder or use something else", to: "/search?flag=low_stock" });
  }
  if (stats?.pending_scans) {
    alerts.push({ glyph: "⧗", tone: "var(--lf-info)", title: `${stats.pending_scans} scans need details`, detail: "scanned at the freezer, not yet named", to: "/pending" });
  }

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" aria-label={`Alerts: ${alerts.length} open`} className="relative grid h-9 w-9 place-items-center rounded-md border border-border bg-card hover:bg-muted">
          <Bell aria-hidden className="h-4 w-4" />
          {alerts.length > 0 && (
            <span className="lf-mono absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-caption font-bold" style={{ background: "var(--lf-warning)", color: "var(--lf-on-primary)" }}>
              {alerts.length}
            </span>
          )}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={6} className="z-50 w-80 rounded-md border border-border bg-popover p-2 shadow-[var(--lf-shadow-md)]">
          <p className="px-2 pb-2 pt-1 text-caption font-bold uppercase tracking-wider text-muted-foreground">Needs attention</p>
          {alerts.length === 0 ? (
            <p className="px-2 pb-2 text-small">✓ Nothing needs attention.</p>
          ) : (
            <ul>
              {alerts.map((alert) => (
                <li key={alert.title}>
                  <Popover.Close asChild>
                    <Link to={alert.to} className="group flex items-start gap-2 rounded-sm px-2 py-2 hover:bg-muted">
                      <span aria-hidden style={{ color: alert.tone }}>{alert.glyph}</span>
                      <span className="flex-1">
                        <span className="block text-small font-bold">{alert.title}</span>
                        <span className="block text-caption text-muted-foreground">{alert.detail}</span>
                      </span>
                      <ChevronRight aria-hidden className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </Popover.Close>
                </li>
              ))}
            </ul>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
