import { Toast } from "@labfetch/ui";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

/**
 * Short confirmations at the bottom centre of the screen (Stagewise layout,
 * LabFetch Toast look). They name the consequence ("Taken out · pUC19"),
 * stay 2.2 s, or 4 s when they offer Undo, and at most 3 are shown.
 */

type ToastRequest = {
  title: string;
  message?: string;
  tone?: "success" | "warning" | "danger" | "info";
  undo?: () => void;
};

type ShownToast = ToastRequest & { id: number };

const MAXIMUM_SHOWN = 3;
const PLAIN_TOAST_MS = 2200;
const UNDO_TOAST_MS = 4000;

const ToastContext = createContext<(toast: ToastRequest) => void>(() => undefined);

export function useToast() {
  return useContext(ToastContext);
}

export function ToastHost({ children }: { children: ReactNode }) {
  const [shownToasts, setShownToasts] = useState<ShownToast[]>([]);
  const nextId = useRef(1);

  const hide = useCallback((toastId: number) => {
    setShownToasts((current) => current.filter((toast) => toast.id !== toastId));
  }, []);

  const show = useCallback(
    (request: ToastRequest) => {
      const toastId = nextId.current++;
      setShownToasts((current) => [...current, { ...request, id: toastId }].slice(-MAXIMUM_SHOWN));
      setTimeout(() => hide(toastId), request.undo ? UNDO_TOAST_MS : PLAIN_TOAST_MS);
    },
    [hide],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4">
        {shownToasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto w-full max-w-[480px] animate-[toast-rise_180ms_ease-out]">
            <Toast
              tone={toast.tone ?? "success"}
              title={toast.title}
              message={toast.message}
              actionLabel={toast.undo ? "Undo" : undefined}
              onAction={toast.undo ? () => { hide(toast.id); toast.undo?.(); } : undefined}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
