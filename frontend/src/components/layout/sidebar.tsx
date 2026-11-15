import { useQuery } from "@tanstack/react-query";
import { Logo } from "@labfetch/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { NavLink } from "react-router";

import { scanningApi } from "@/api/scanning";
import { usePermissions, useSession } from "@/features/auth/session";
import { useLabelQueue } from "@/features/labels/queue/use-label-queue";
import { cn } from "@/lib/cn";

import { FOOTER_LINKS, NAVIGATION_GROUPS, useLinkFilter, type NavigationLink } from "./navigation";

type SidebarProps = { isCollapsed: boolean; onToggleCollapsed: () => void; onNavigate: () => void };

/** 252 px sidebar with grouped links; collapses to a 56 px icon rail (Stagewise layout). */
export function Sidebar({ isCollapsed, onToggleCollapsed, onNavigate }: SidebarProps) {
  const { data: session } = useSession();
  const permissions = usePermissions();
  const isAllowed = useLinkFilter(permissions);
  const pendingScans = useQuery({
    queryKey: ["pending-scans"],
    queryFn: scanningApi.pendingScans,
    enabled: permissions.hasAnywhere("items.add"),
    refetchInterval: 60_000,
  });
  const labelQueue = useLabelQueue();
  const counts = { pendingScans: pendingScans.data?.count ?? 0, labelQueue: labelQueue.data?.count ?? 0 };

  return (
    <nav aria-label="Main" data-tour="nav" className="flex h-full flex-col px-3 py-4">
      <NavLink to="/" onClick={onNavigate} className={cn("mb-2 flex items-center gap-3 rounded-md px-2 py-1", isCollapsed && "justify-center px-0")} aria-label="LabFetch dashboard">
        <Logo variant="icon" size={32} />
        {!isCollapsed && (
          <span className="min-w-0">
            <span className="block font-bold leading-tight">LabFetch</span>
            <span className="block truncate text-caption text-muted-foreground">{session?.user?.lab_name}</span>
          </span>
        )}
      </NavLink>

      <div className="flex-1 overflow-y-auto">
        {NAVIGATION_GROUPS.map((group) => {
          const links = group.links.filter(isAllowed);
          if (links.length === 0) return null;
          return (
            <div key={group.title}>
              {isCollapsed ? (
                <div className="mx-2 mb-1 mt-4 h-px bg-border" />
              ) : (
                <p className="mb-1.5 mt-4 px-2.5 text-caption font-bold uppercase tracking-[.06em] text-muted-foreground">{group.title}</p>
              )}
              {links.map((link) => (
                <SidebarLink key={link.to} link={link} isCollapsed={isCollapsed} badge={link.countBadge ? counts[link.countBadge] : undefined} onNavigate={onNavigate} />
              ))}
            </div>
          );
        })}
      </div>

      <div className="border-t border-border pt-3">
        {FOOTER_LINKS.filter(isAllowed).map((link) => (
          <SidebarLink key={link.to} link={link} isCollapsed={isCollapsed} onNavigate={onNavigate} />
        ))}
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="mt-1 hidden min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-small text-muted-foreground hover:bg-muted lg:flex"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <ChevronRight aria-hidden className="mx-auto h-4 w-4" /> : <><ChevronLeft aria-hidden className="h-4 w-4" /> Collapse</>}
        </button>
      </div>
    </nav>
  );
}

function SidebarLink({ link, isCollapsed, badge, onNavigate }: { link: NavigationLink; isCollapsed: boolean; badge?: number; onNavigate: () => void }) {
  const Icon = link.icon;
  return (
    <NavLink
      to={link.to}
      end={link.to === "/" || link.to === "/labels" || link.to === "/scan"}
      onClick={onNavigate}
      title={isCollapsed ? link.label : undefined}
      aria-label={isCollapsed ? link.label : undefined}
      className={({ isActive }) =>
        cn(
          "relative flex min-h-9 items-center gap-2 rounded-md px-2.5 text-small",
          isCollapsed && "justify-center px-0",
          isActive
            ? "bg-muted font-bold text-primary shadow-[inset_3px_0_0_var(--lf-primary)]"
            : "text-foreground hover:bg-muted",
        )
      }
    >
      <Icon aria-hidden className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      {!isCollapsed && <span className="flex-1 truncate">{link.label}</span>}
      {badge !== undefined && badge > 0 && (
        <span
          className={cn("lf-mono rounded-full px-1.5 text-caption font-bold", isCollapsed && "absolute right-0.5 top-0.5")}
          style={{ background: "var(--lf-warning-bg)", color: "var(--lf-warning-text)" }}
          aria-label={`${badge} waiting`}
        >
          {badge}
        </span>
      )}
    </NavLink>
  );
}
