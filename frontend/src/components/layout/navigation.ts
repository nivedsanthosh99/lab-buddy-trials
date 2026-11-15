import {
  Boxes, ClipboardList, MonitorSmartphone, FileUp, Home, Inbox, Printer, ScanLine, Search, Settings, Shapes, Shield, Tags, Trash2, Users, UsersRound, Zap,
  type LucideIcon,
} from "lucide-react";

export type NavigationLink = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown only if the person has this permission somewhere (the server checks again). */
  needs?: string;
  needsLabWide?: string;
  /** Shows a count beside the link: scans waiting for details, or labels waiting to print. */
  countBadge?: "pendingScans" | "labelQueue";
};

export type NavigationGroup = { title: string; links: NavigationLink[] };

/** The sidebar, grouped as in the Stagewise layout: Work · Make · Flow · Oversight. */
export const NAVIGATION_GROUPS: NavigationGroup[] = [
  {
    title: "Work",
    links: [
      { to: "/", label: "Dashboard", icon: Home },
      { to: "/search", label: "Search", icon: Search },
      { to: "/storage", label: "Storage", icon: Boxes, needs: "storage.view" },
      { to: "/scan", label: "Scan", icon: ScanLine },
      { to: "/item-types", label: "Item types", icon: Shapes, needsLabWide: "items.manage_types" },
    ],
  },
  {
    title: "Make",
    links: [
      { to: "/labels/designer", label: "Label maker", icon: Tags, needs: "labels.print" },
      { to: "/labels", label: "Label queue", icon: Printer, needs: "labels.print", countBadge: "labelQueue" },
    ],
  },
  {
    title: "Flow",
    links: [
      { to: "/scan/live", label: "Live scan list", icon: MonitorSmartphone },
      { to: "/pending", label: "Pending", icon: Inbox, needs: "items.add", countBadge: "pendingScans" },
      { to: "/import", label: "Import & export", icon: FileUp, needsLabWide: "data.export" },
      { to: "/trash", label: "Trash", icon: Trash2, needs: "items.restore" },
    ],
  },
  {
    title: "Oversight",
    links: [
      { to: "/admin/audit-log", label: "Audit log", icon: ClipboardList, needsLabWide: "admin.view_audit_log" },
      { to: "/admin/people", label: "People", icon: Users, needsLabWide: "people.invite" },
      { to: "/admin/groups", label: "Groups", icon: UsersRound, needsLabWide: "people.manage_groups" },
      { to: "/admin/roles", label: "Roles & access", icon: Shield, needsLabWide: "people.assign_roles" },
    ],
  },
];

export const FOOTER_LINKS: NavigationLink[] = [
  { to: "/bench", label: "Bench mode", icon: Zap },
  { to: "/admin/settings", label: "Settings", icon: Settings, needsLabWide: "admin.lab_settings" },
];

export function useLinkFilter(permissions: { hasAnywhere: (code: string) => boolean; hasLabWide: (code: string) => boolean }) {
  return (link: NavigationLink) =>
    (!link.needs || permissions.hasAnywhere(link.needs)) && (!link.needsLabWide || permissions.hasLabWide(link.needsLabWide));
}
