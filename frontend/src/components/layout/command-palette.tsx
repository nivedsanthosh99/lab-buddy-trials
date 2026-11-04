import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { useNavigate } from "react-router";

import { itemsApi } from "@/api/items";
import { LocationPath, SampleId } from "@labfetch/ui";
import { TypePill } from "@/components/data/type-pill";
import { usePermissions } from "@/features/auth/session";
import { locationSegments } from "@/features/items/item-list";

import { FOOTER_LINKS, NAVIGATION_GROUPS, useLinkFilter } from "./navigation";

type PaletteEntry = { group: "Actions" | "Go to" | "Items"; key: string; label: string; run: () => void; detail?: ReactNode };

/** ⌘K: one box for actions, pages and items (Stagewise command palette). */
export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const permissions = usePermissions();
  const isAllowed = useLinkFilter(permissions);
  const [typedText, setTypedText] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const [debouncedText, setDebouncedText] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedText(typedText.trim()), 180);
    return () => clearTimeout(timer);
  }, [typedText]);
  useEffect(() => { if (!open) setTypedText(""); }, [open]);
  useEffect(() => setHighlighted(0), [debouncedText]);

  const items = useQuery({
    queryKey: ["items", "palette", debouncedText],
    queryFn: () => itemsApi.search({ q: debouncedText, page: 1 }),
    enabled: open && debouncedText.length > 1,
  });

  const go = (path: string) => { onOpenChange(false); navigate(path); };
  const matches = (label: string) => !typedText || label.toLowerCase().includes(typedText.toLowerCase());
  const entries: PaletteEntry[] = [
    { group: "Actions" as const, key: "scan", label: "Scan in", run: () => go("/scan") },
    { group: "Actions" as const, key: "bench", label: "Open bench mode", run: () => go("/bench") },
    { group: "Actions" as const, key: "find", label: `Search for “${typedText}”`, run: () => go(`/search?q=${encodeURIComponent(typedText)}`) },
    ...[...NAVIGATION_GROUPS.flatMap((group) => group.links), ...FOOTER_LINKS]
      .filter(isAllowed)
      .map((link) => ({ group: "Go to" as const, key: link.to, label: link.label, run: () => go(link.to) })),
  ].filter((entry) => (entry.key === "find" ? typedText.length > 0 : matches(entry.label)));
  for (const item of (items.data?.results ?? []).slice(0, 6)) {
    const segments = locationSegments(item);
    entries.push({
      group: "Items",
      key: `item-${item.id}`,
      label: item.name,
      run: () => go(`/items/${item.id}`),
      detail: (
        <span className="flex items-center gap-2">
          <TypePill presetKey={item.item_type_preset} name={item.item_type_name} />
          <SampleId value={item.short_id} appearance="plain" />
          {segments && <LocationPath segments={segments} />}
        </span>
      ),
    });
  }

  const handleKeys = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setHighlighted((current) => Math.min(entries.length - 1, current + 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setHighlighted((current) => Math.max(0, current - 1)); }
    if (event.key === "Enter") { event.preventDefault(); entries[highlighted]?.run(); }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/35" />
        <DialogPrimitive.Content
          aria-label="Command palette"
          className="fixed left-1/2 top-[20%] z-50 w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-lg border border-border bg-popover shadow-[var(--lf-shadow-lg)]"
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Type to find a page, an action or an item. Arrow keys move, Enter opens.</DialogPrimitive.Description>
          <label className="flex items-center gap-2 border-b border-border px-4">
            <Search aria-hidden className="h-4 w-4 text-muted-foreground" />
            <input
              autoFocus
              className="h-12 flex-1 bg-transparent outline-none"
              placeholder="Type a command or search…"
              value={typedText}
              onChange={(event) => setTypedText(event.target.value)}
              onKeyDown={handleKeys}
              role="combobox"
              aria-expanded
              aria-controls="palette-results"
              aria-activedescendant={entries[highlighted] ? `palette-${entries[highlighted]!.key}` : undefined}
            />
            <kbd>Esc</kbd>
          </label>
          <ul id="palette-results" role="listbox" className="max-h-96 overflow-y-auto p-2">
            {entries.map((entry, index) => (
              <li key={entry.key}>
                {(index === 0 || entries[index - 1]!.group !== entry.group) && (
                  <p className="px-2 pb-1 pt-2 text-caption font-bold uppercase tracking-wider text-muted-foreground">{entry.group}</p>
                )}
                <div
                  id={`palette-${entry.key}`}
                  role="option"
                  aria-selected={index === highlighted}
                  onMouseEnter={() => setHighlighted(index)}
                  onClick={entry.run}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-2 py-2 text-small aria-selected:bg-muted"
                >
                  <span className="font-bold">{entry.label}</span>
                  {entry.detail}
                </div>
              </li>
            ))}
            {entries.length === 0 && <li className="px-2 py-3 text-small text-muted-foreground">Nothing matches. Press Enter on “Search for…” to search every item.</li>}
          </ul>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
