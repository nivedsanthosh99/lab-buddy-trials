import { useState } from "react";

import type { LabelElement, LabelSampleRow } from "@/api/types";

import { ElementVisual } from "./element-visual";
import { clampToLabel, elementWarnings, SAFE_MARGIN_PX, usableWidth, type LabelSize } from "./geometry";
import { LabelFace } from "./label-face";
import { Rulers } from "./rulers";
import { blockingElement, moveWithoutOverlap } from "./overlap";
import { snapToGuides, type Guides } from "./snapping";
import { usePointerDrag } from "./use-pointer-drag";

type DesignCanvasProps = {
  size: LabelSize;
  elements: LabelElement[];
  row: LabelSampleRow;
  zoom: number;
  selectedId: string | null;
  onSelect: (elementId: string | null) => void;
  onBeginChange: () => void;
  onLiveChange: (elements: LabelElement[]) => void;
  /** Elements that overlap another (left over from older designs): outlined in red. */
  overlappingIds?: Set<string>;
};

/** The label at true scale × zoom. Drag to move, pull the corner to resize, click empty space to deselect. */
export function DesignCanvas({ size, elements, row, zoom, selectedId, onSelect, onBeginChange, onLiveChange, overlappingIds }: DesignCanvasProps) {
  const startDrag = usePointerDrag(zoom);
  const [guides, setGuides] = useState<Guides>({ vertical: [], horizontal: [] });

  const replace = (updated: LabelElement) => elements.map((element) => (element.id === updated.id ? updated : element));

  const startMove = (event: React.PointerEvent, element: LabelElement) => {
    onSelect(element.id);
    onBeginChange();
    const others = elements.filter((other) => other.id !== element.id);
    // Where the element last was without overlapping anything: it slides
    // along whatever is in its way, and never ends up on top of it.
    let lastFree = element;
    startDrag(
      event,
      (deltaX, deltaY) => {
        const moved = clampToLabel({ ...element, x: element.x + deltaX, y: element.y + deltaY }, size);
        const snapped = snapToGuides(moved, others, size);
        lastFree = moveWithoutOverlap(lastFree, clampToLabel(snapped.element, size), others);
        setGuides(snapped.guides);
        onLiveChange(replace(lastFree));
      },
      () => setGuides({ vertical: [], horizontal: [] }),
    );
  };

  const startResize = (event: React.PointerEvent, element: LabelElement) => {
    // The handle sits inside the element: don't let the press also start a move.
    event.stopPropagation();
    onBeginChange();
    const isSquareCode = element.kind === "qr" || element.kind === "datamatrix";
    const others = elements.filter((other) => other.id !== element.id);
    let lastFree = element;
    startDrag(
      event,
      (deltaX, deltaY, shiftKey) => {
        let width = element.width + deltaX;
        let height = element.height + deltaY;
        if (isSquareCode || shiftKey) {
          const ratio = element.height / element.width;
          height = width * ratio;
        }
        // Growing stops at the neighbouring element (just one side, if only one is blocked).
        const wanted = clampToLabel({ ...element, width, height }, size);
        lastFree = isSquareCode || shiftKey
          ? (blockingElement(wanted, others) ? lastFree : wanted)
          : moveWithoutOverlap(lastFree, wanted, others);
        onLiveChange(replace(lastFree));
      },
      () => undefined,
    );
  };

  return (
    <div className="inline-flex flex-col">
      <Rulers size={size} zoom={zoom}>
        <div onPointerDown={(event) => { if (event.target === event.currentTarget) onSelect(null); }}>
          <LabelFace size={size} elements={elements} row={row} scale={zoom} namesClearTail>
            {/* The 1 mm safe margin: anything outside may be cut off. */}
            <div
              aria-hidden
              className="pointer-events-none absolute border border-dashed"
              style={{ borderColor: "rgb(0 0 0 / .15)", left: SAFE_MARGIN_PX * zoom, top: SAFE_MARGIN_PX * zoom, width: (usableWidth(size) - 2 * SAFE_MARGIN_PX) * zoom, height: (size.heightPx - 2 * SAFE_MARGIN_PX) * zoom, borderRadius: size.shape === "circle" ? "50%" : 0 }}
            />
            <div className="absolute inset-0" onPointerDown={() => onSelect(null)} />
            {elements.map((element) => {
              const isSelected = element.id === selectedId;
              const warnings = elementWarnings(element, size);
              return (
                <div key={element.id}>
                  <ElementVisual element={element} row={row} scale={zoom} />
                  <button
                    type="button"
                    aria-label={`${element.kind === "field" ? element.field : element.kind} element${warnings.length ? `: ${warnings.join(" ")}` : ""}`}
                    aria-pressed={isSelected}
                    title={warnings.join(" ") || undefined}
                    onPointerDown={(event) => startMove(event, element)}
                    onFocus={() => onSelect(element.id)}
                    className="absolute cursor-move rounded-[2px] outline-none"
                    style={{
                      left: element.x * zoom, top: element.y * zoom, width: element.width * zoom, height: Math.max(element.height * zoom, 6),
                      boxShadow: overlappingIds?.has(element.id) ? "0 0 0 2px var(--lf-danger)" : isSelected ? "0 0 0 2px var(--lf-primary)" : warnings.length ? "0 0 0 1.5px var(--lf-warning)" : "0 0 0 1px rgb(114 99 184 / .25)",
                    }}
                  >
                    {isSelected && (
                      <span
                        aria-hidden
                        onPointerDown={(event) => startResize(event, element)}
                        className="absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize rounded-sm border-2 border-white"
                        style={{ background: "var(--lf-primary)" }}
                      />
                    )}
                  </button>
                </div>
              );
            })}
            {guides.vertical.map((line) => <div key={`v${line}`} aria-hidden className="pointer-events-none absolute inset-y-0 w-px" style={{ left: line * zoom, background: "#e0249a" }} />)}
            {guides.horizontal.map((line) => <div key={`h${line}`} aria-hidden className="pointer-events-none absolute inset-x-0 h-px" style={{ top: line * zoom, background: "#e0249a" }} />)}
          </LabelFace>
        </div>
      </Rulers>
    </div>
  );
}
