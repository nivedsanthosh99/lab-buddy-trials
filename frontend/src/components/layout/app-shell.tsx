import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet } from "react-router";

import { useOpenScannedCode } from "@/components/scanner/open-scanned-code";
import { useUsbScanner } from "@/components/scanner/use-usb-scanner";
import { useSession } from "@/features/auth/session";
import { cn } from "@/lib/cn";

import { CommandPalette } from "./command-palette";
import { useGlobalShortcuts } from "./keyboard-shortcuts";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";

const COLLAPSED_KEY = "labfetch-sidebar-collapsed";

function readCollapsed() {
  try {
    return window.localStorage.getItem(COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * The frame (Stagewise layout): a fixed sidebar, a 64 px top bar over the
 * content, and a content column that scrolls on its own.
 */
export function AppShell() {
  const { data: session } = useSession();
  const [isCollapsed, setIsCollapsed] = useState(readCollapsed);
  const [mobileMenuIsOpen, setMobileMenuIsOpen] = useState(false);
  const [paletteIsOpen, setPaletteIsOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const openScannedCode = useOpenScannedCode();
  useUsbScanner((scannedText) => void openScannedCode(scannedText));
  useGlobalShortcuts({
    focusSearch: useCallback(() => searchInput.current?.focus(), []),
    openPalette: useCallback(() => setPaletteIsOpen(true), []),
  });

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    try {
      window.localStorage.setItem(COLLAPSED_KEY, String(next));
    } catch {
      // Storage can be blocked in private windows; the choice then lasts until reload.
    }
  };

  const headerRef = useHeaderHeightVariable();

  return (
    <div className="flex min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-card focus:p-2">
        Skip to content
      </a>
      {mobileMenuIsOpen && <div className="fixed inset-0 z-30 bg-black/35 lg:hidden" onClick={() => setMobileMenuIsOpen(false)} />}
      <aside
        className={cn(
          "no-print fixed inset-y-0 left-0 z-40 w-[252px] border-r border-border bg-card transition-transform lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0",
          isCollapsed && "lg:w-14",
          mobileMenuIsOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Sidebar isCollapsed={isCollapsed && !mobileMenuIsOpen} onToggleCollapsed={toggleCollapsed} onNavigate={() => setMobileMenuIsOpen(false)} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        {/* The banner and top bar stick together; the side panel opens just below them. */}
        <div ref={headerRef} className="no-print sticky top-0 z-30">
          {session?.demo_mode && (
            <p role="status" className="px-4 py-1.5 text-center text-small font-bold" style={{ background: "var(--lf-warning-bg)", color: "var(--lf-warning-text)" }}>
              Demo mode: anyone can sign in as admin / admin. Don't keep real lab data here.
            </p>
          )}
          <TopBar searchInput={searchInput} onOpenPalette={() => setPaletteIsOpen(true)} onOpenMobileMenu={() => setMobileMenuIsOpen(true)} />
        </div>
        <main id="main" className="w-full max-w-[1440px] flex-1 px-4 py-6 lg:px-8">
          <Outlet />
        </main>
      </div>
      <CommandPalette open={paletteIsOpen} onOpenChange={setPaletteIsOpen} />
    </div>
  );
}

/** Keeps --header-height on the page equal to the sticky header's height, for panels that sit under it. */
function useHeaderHeightVariable() {
  const headerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const update = () => document.documentElement.style.setProperty("--header-height", `${header.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return headerRef;
}
