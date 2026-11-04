import { useCallback, useEffect, useRef } from "react";

type DragMove = (deltaX: number, deltaY: number, shiftKey: boolean) => void;

/**
 * Pointer dragging that behaves the same at every zoom: movement is divided
 * by the zoom, and the listeners live on the window while a drag lasts and
 * are always removed afterwards.
 */
export function usePointerDrag(zoom: number) {
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);

  return useCallback(
    (startEvent: React.PointerEvent, onMove: DragMove, onEnd: () => void) => {
      startEvent.preventDefault();
      const startX = startEvent.clientX;
      const startY = startEvent.clientY;
      const handleMove = (event: PointerEvent) => onMove((event.clientX - startX) / zoom, (event.clientY - startY) / zoom, event.shiftKey);
      const handleUp = () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        cleanup.current = null;
        onEnd();
      };
      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp);
      cleanup.current = handleUp;
    },
    [zoom],
  );
}
