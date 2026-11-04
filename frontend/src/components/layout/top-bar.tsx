import { Menu as MenuIcon, Search } from "lucide-react";
import { useState, type FormEvent, type RefObject } from "react";
import { useNavigate } from "react-router";

import { AddMenu } from "./add-menu";
import { AlertsMenu } from "./alerts-menu";
import { UserMenu } from "./user-menu";

type TopBarProps = {
  searchInput: RefObject<HTMLInputElement | null>;
  onOpenPalette: () => void;
  onOpenMobileMenu: () => void;
};

/** 64 px bar over the content: search, "+ Add", alerts and the user menu (Stagewise layout). */
export function TopBar({ searchInput, onOpenPalette, onOpenMobileMenu }: TopBarProps) {
  const navigate = useNavigate();
  const [typedText, setTypedText] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    navigate(`/search?q=${encodeURIComponent(typedText.trim())}`);
    setTypedText("");
    searchInput.current?.blur();
  };

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background px-4 lg:px-6">
      <button type="button" className="grid h-9 w-9 place-items-center rounded-md hover:bg-muted lg:hidden" aria-label="Menu" onClick={onOpenMobileMenu}>
        <MenuIcon aria-hidden className="h-5 w-5" />
      </button>
      <form onSubmit={submit} role="search" className="relative w-full max-w-[380px]">
        <label htmlFor="top-search" className="sr-only">Search anything</label>
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id="top-search"
          ref={searchInput}
          type="search"
          value={typedText}
          onChange={(event) => setTypedText(event.target.value)}
          placeholder="Search anything…"
          className="h-[38px] w-full rounded-md border border-border bg-card pl-9 pr-14 text-small outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/20"
        />
        <button type="button" onClick={onOpenPalette} className="absolute right-2 top-1/2 -translate-y-1/2" aria-label="Open command palette">
          <kbd>⌘K</kbd>
        </button>
      </form>
      <div className="ml-auto flex items-center gap-2">
        <AddMenu />
        <AlertsMenu />
        <UserMenu />
      </div>
    </header>
  );
}
