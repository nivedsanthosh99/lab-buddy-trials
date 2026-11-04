import { useEffect } from "react";

function isTypingInAField(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

/** "/" focuses search; ⌘K (Ctrl+K on Windows and Linux) opens the command palette. */
export function useGlobalShortcuts({ focusSearch, openPalette }: { focusSearch: () => void; openPalette: () => void }) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openPalette();
      } else if (event.key === "/" && !isTypingInAField(event.target)) {
        event.preventDefault();
        focusSearch();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [focusSearch, openPalette]);
}
