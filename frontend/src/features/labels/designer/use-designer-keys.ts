import { useEffect } from "react";

function isTypingInAField(target: EventTarget | null) {
  return target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

type DesignerKeys = {
  onNudge: (deltaX: number, deltaY: number) => void;
  onDelete: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onPreviousRow: () => void;
  onNextRow: () => void;
};

/** Arrow keys nudge (Shift = 8 px), Delete removes, ⌘Z / ⇧⌘Z undo and redo, [ and ] step sample rows. */
export function useDesignerKeys(keys: DesignerKeys) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const isCommand = event.metaKey || event.ctrlKey;
      if (isCommand && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) keys.onRedo();
        else keys.onUndo();
        return;
      }
      if (isCommand && event.key.toLowerCase() === "y") { event.preventDefault(); keys.onRedo(); return; }
      if (isTypingInAField(event.target)) return;
      const step = event.shiftKey ? 8 : 1;
      const nudges: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (nudges[event.key]) { event.preventDefault(); keys.onNudge(...nudges[event.key]!); }
      else if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); keys.onDelete(); }
      else if (event.key === "[") keys.onPreviousRow();
      else if (event.key === "]") keys.onNextRow();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [keys]);
}
