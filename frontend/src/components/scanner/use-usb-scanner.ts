import { useEffect, useRef } from "react";

/**
 * USB barcode scanners act like a keyboard that types very fast and then
 * presses Enter. This listens everywhere in the app and calls `onScan`
 * when it sees that pattern, so people can scan without clicking a box.
 *
 * Typing into a text field is left alone, so nothing is ever stolen from a form.
 */
const MAXIMUM_GAP_BETWEEN_KEYS_MS = 40;
const MINIMUM_CODE_LENGTH = 4;

function isTypingInAField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

export function useUsbScanner(onScan: (scannedText: string) => void) {
  const typedCharacters = useRef("");
  const lastKeyTime = useRef(0);
  const latestOnScan = useRef(onScan);
  latestOnScan.current = onScan;

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (isTypingInAField(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const now = performance.now();
      if (now - lastKeyTime.current > MAXIMUM_GAP_BETWEEN_KEYS_MS) typedCharacters.current = "";
      lastKeyTime.current = now;

      if (event.key === "Enter") {
        if (typedCharacters.current.length >= MINIMUM_CODE_LENGTH) {
          event.preventDefault();
          latestOnScan.current(typedCharacters.current);
        }
        typedCharacters.current = "";
      } else if (event.key.length === 1) {
        typedCharacters.current += event.key;
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);
}
