import {
  Boxes, ClipboardList, FileUp, Home, Inbox, Printer, ScanLine, Search, Settings, Shield, Trash2, Users, Zap,
  type LucideIcon,
} from "lucide-react";

export type NavigationLink = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown only if the person has this permission somewhere (the server checks again). */
  needs?: string;
  needsLabWide?: string;
};

export const MAIN_LINKS: NavigationLink[] = [
  { to: "/", label: "Home", icon: Home },
  { to: "/search", label: "Find", icon: Search },
  { to: "/storage", label: "Storage", icon: Boxes, needs: "storage.view" },
  { to: "/scan", label: "Scan", icon: ScanLine },
  { to: "/bench", label: "Bench mode", icon: Zap },
  { to: "/pending", label: "Pending scans", icon: Inbox, needs: "items.add" },
  { to: "/labels", label: "Labels", icon: Printer, needs: "labels.print" },
  { to: "/import", label: "Import & export", icon: FileUp, needsLabWide: "data.export" },
  { to: "/trash", label: "Trash", icon: Trash2, needs: "items.restore" },
];

export const ADMIN_LINKS: NavigationLink[] = [
  { to: "/admin/people", label: "People", icon: Users, needsLabWide: "people.invite" },
  { to: "/admin/groups", label: "Groups", icon: ClipboardList, needsLabWide: "people.manage_groups" },
  { to: "/admin/roles", label: "Roles & access", icon: Shield, needsLabWide: "people.assign_roles" },
  { to: "/admin/settings", label: "Lab settings", icon: Settings, needsLabWide: "admin.lab_settings" },
  { to: "/admin/audit-log", label: "Audit log", icon: ClipboardList, needsLabWide: "admin.view_audit_log" },
];
