import { useQuery } from "@tanstack/react-query";

import { dashboardApi } from "@/api/dashboard";
import { ErrorMessage } from "@/components/ui/alert";
import { Loading, PageHeader } from "@/components/ui/page";
import { usePermissions, useSession } from "@/features/auth/session";

import { NeedsAttention } from "./needs-attention";
import { RecentActivity } from "./recent-activity";
import { StatCard } from "./stat-card";
import { StorageStrip } from "./storage-strip";

/** The landing page: a set of doors. Every number and row leads somewhere useful. */
export function DashboardPage() {
  const { data: session } = useSession();
  const permissions = usePermissions();
  const summary = useQuery({ queryKey: ["dashboard"], queryFn: dashboardApi.summary });
  const today = new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

  return (
    <>
      <PageHeader title="Overview" actions={<span className="text-small text-muted-foreground">{today} · {session?.user?.display_name}</span>} />
      {summary.isPending && <Loading />}
      <ErrorMessage error={summary.error} />
      {summary.data && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4" data-tour="dashboard-stats">
            <StatCard
              label="Records"
              value={String(summary.data.stats.records)}
              detail={summary.data.stats.added_this_week ? `+${summary.data.stats.added_this_week} this week` : "none added this week"}
              detailTone={summary.data.stats.added_this_week ? "good" : undefined}
              to="/search"
            />
            <StatCard
              label="Flagged"
              value={String(summary.data.stats.flagged)}
              detail={`${summary.data.stats.expiring} expiring · ${summary.data.stats.low_on_stock} low`}
              detailTone={summary.data.stats.flagged ? "warn" : undefined}
              to={summary.data.stats.expiring ? "/search?flag=expiring" : "/search?flag=low_stock"}
            />
            <StatCard
              label="Positions free"
              value={summary.data.stats.free_positions === null ? "—" : String(summary.data.stats.free_positions)}
              detail={summary.data.stats.free_share === null ? "no boxes with slots yet" : `${summary.data.stats.free_share} % free`}
              to="/storage"
            />
            <StatCard
              label="Pending scans"
              value={String(summary.data.stats.pending_scans)}
              detail={summary.data.stats.pending_scans ? "need a name" : "all described"}
              detailTone={summary.data.stats.pending_scans ? "warn" : "good"}
              to="/pending"
            />
          </div>
          <div data-tour="dashboard-storage"><StorageStrip units={summary.data.storage_units} /></div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]">
            <div data-tour="dashboard-attention" className="min-w-0"><NeedsAttention summary={summary.data} /></div>
            <div data-tour="dashboard-activity" className="min-w-0"><RecentActivity entries={summary.data.recent_activity} canSeeAuditLog={permissions.hasLabWide("admin.view_audit_log")} /></div>
          </div>
        </>
      )}
    </>
  );
}
