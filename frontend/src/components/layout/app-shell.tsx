import { LogOut, Menu, UserRound } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";

import { authApi } from "@/api/auth";
import { useOpenScannedCode } from "@/components/scanner/open-scanned-code";
import { useUsbScanner } from "@/components/scanner/use-usb-scanner";
import { Button } from "@/components/ui/button";
import { usePermissions, useRefreshSession, useSession } from "@/features/auth/session";
import { cn } from "@/lib/cn";

import { ADMIN_LINKS, MAIN_LINKS, type NavigationLink } from "./navigation";

export function AppShell() {
  const { data: session } = useSession();
  const [menuIsOpen, setMenuIsOpen] = useState(false);
  const openScannedCode = useOpenScannedCode();
  useUsbScanner((scannedText) => void openScannedCode(scannedText));

  return (
    <div className="min-h-screen lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-surface focus:p-2">
        Skip to content
      </a>
      <header className="no-print flex items-center justify-between border-b border-line bg-surface px-4 py-3 lg:hidden">
        <span className="font-display font-bold">{session?.user?.lab_name ?? "Lab Buddy"}</span>
        <Button variant="ghost" size="icon" aria-label="Menu" aria-expanded={menuIsOpen} onClick={() => setMenuIsOpen(!menuIsOpen)}>
          <Menu aria-hidden />
        </Button>
      </header>
      <aside
        className={cn(
          "no-print border-r border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-screen lg:w-60 lg:shrink-0 lg:overflow-y-auto",
          menuIsOpen ? "block" : "hidden",
        )}
      >
        <Sidebar onNavigate={() => setMenuIsOpen(false)} />
      </aside>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 p-4 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const { data: session } = useSession();
  const permissions = usePermissions();
  const refreshSession = useRefreshSession();
  const navigate = useNavigate();

  const isAllowed = (link: NavigationLink) =>
    (!link.needs || permissions.hasAnywhere(link.needs)) && (!link.needsLabWide || permissions.hasLabWide(link.needsLabWide));
  const adminLinks = ADMIN_LINKS.filter(isAllowed);

  const signOut = async () => {
    await authApi.signOut();
    await refreshSession();
    navigate("/sign-in");
  };

  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-1 p-3">
      <p className="hidden px-3 pb-3 pt-1 font-display text-lg font-bold lg:block">{session?.user?.lab_name ?? "Lab Buddy"}</p>
      {MAIN_LINKS.filter(isAllowed).map((link) => (
        <SidebarLink key={link.to} link={link} onNavigate={onNavigate} />
      ))}
      {adminLinks.length > 0 && <p className="mt-4 px-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">Admin</p>}
      {adminLinks.map((link) => (
        <SidebarLink key={link.to} link={link} onNavigate={onNavigate} />
      ))}
      <div className="mt-auto border-t border-line pt-3">
        <SidebarLink link={{ to: "/account", label: session?.user?.display_name ?? "Account", icon: UserRound }} onNavigate={onNavigate} />
        <button type="button" onClick={signOut} className="flex w-full items-center gap-3 rounded-control px-3 py-2 text-sm hover:bg-canvas">
          <LogOut aria-hidden className="h-4 w-4" /> Sign out
        </button>
      </div>
    </nav>
  );
}

function SidebarLink({ link, onNavigate }: { link: NavigationLink; onNavigate: () => void }) {
  const Icon = link.icon;
  return (
    <NavLink
      to={link.to}
      end={link.to === "/"}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn("flex items-center gap-3 rounded-control px-3 py-2 text-sm", isActive ? "bg-brand-soft font-semibold text-brand-strong" : "hover:bg-canvas")
      }
    >
      <Icon aria-hidden className="h-4 w-4" /> {link.label}
    </NavLink>
  );
}
