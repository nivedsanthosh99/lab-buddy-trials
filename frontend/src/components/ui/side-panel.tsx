import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

type SidePanelProps = { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode };

/**
 * A 420 px panel that slides in from the right, under the top bar, without
 * covering the sidebar, so you keep your place (Stagewise layout).
 * Esc closes it and focus goes back to where it came from.
 */
export function SidePanel({ title, onClose, children, footer }: SidePanelProps) {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  return (
    <aside
      role="dialog"
      aria-label={typeof title === "string" ? title : "Details"}
      className="fixed bottom-0 right-0 top-[var(--header-height,4rem)] z-20 flex w-full max-w-[420px] animate-[panel-in_180ms_ease-out] flex-col border-l border-border bg-popover shadow-[var(--lf-shadow-lg)]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0 font-bold">{title}</div>
        <button ref={closeButton} type="button" aria-label="Close" onClick={onClose} className="rounded-md p-1.5 hover:bg-muted">
          <X aria-hidden className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <div className="border-t border-border px-5 py-3">{footer}</div>}
    </aside>
  );
}
