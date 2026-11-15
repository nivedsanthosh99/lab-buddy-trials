import { Pointer, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";

import { findTarget } from "./find-target";
import type { Tour } from "./tour-types";

type Box = { top: number; left: number; width: number; height: number };

const SPOTLIGHT_PADDING = 6;
const CARD_WIDTH = 320;
const GAP = 14;

/**
 * An animated walkthrough: the page dims, a spotlight glides to each part
 * in turn with a pulsing ring, a hand shows the gesture (tap, drag or type),
 * and a card explains it. Esc closes; the arrow keys step through.
 */
export function GuidedTour({ tour, onClose }: { tour: Tour; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const step = tour.steps[index]!;
  const isLast = index === tour.steps.length - 1;

  const measure = useCallback(() => {
    const target = findTarget(step);
    if (!target) return setBox(null);
    const rect = target.getBoundingClientRect();
    setBox({ top: rect.top - SPOTLIGHT_PADDING, left: rect.left - SPOTLIGHT_PADDING, width: rect.width + 2 * SPOTLIGHT_PADDING, height: rect.height + 2 * SPOTLIGHT_PADDING });
  }, [step]);

  // Bring the part into view, then follow it while the page scrolls or resizes.
  useLayoutEffect(() => {
    findTarget(step)?.scrollIntoView({ block: "center", inline: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    measure();
    const remeasure = () => measure();
    const settle = window.setInterval(remeasure, 120);
    const stopSettling = window.setTimeout(() => window.clearInterval(settle), 900);
    window.addEventListener("resize", remeasure);
    window.addEventListener("scroll", remeasure, true);
    return () => {
      window.clearInterval(settle);
      window.clearTimeout(stopSettling);
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("scroll", remeasure, true);
    };
  }, [step, measure]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") setIndex((current) => Math.min(current + 1, tour.steps.length - 1));
      if (event.key === "ArrowLeft") setIndex((current) => Math.max(current - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, tour.steps.length]);

  return createPortal(
    <div className="lf-tour fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={`How to use ${tour.name}`}>
      {/* Clicks outside the card don't reach the page, so the tour can't be broken by accident. */}
      <div className="absolute inset-0" onClick={(event) => event.stopPropagation()} />
      {box ? (
        <div className="lf-tour-spotlight" style={box} aria-hidden>
          <span className="lf-tour-ring" />
          {step.gesture && <Hand gesture={step.gesture} key={`${index}-${step.gesture}`} />}
        </div>
      ) : (
        <div className="absolute inset-0 bg-black/50" aria-hidden />
      )}
      <TourCard
        key={index}
        box={box}
        title={step.title}
        text={step.text}
        position={`${index + 1} of ${tour.steps.length}`}
        isFirst={index === 0}
        isLast={isLast}
        onBack={() => setIndex(index - 1)}
        onNext={() => (isLast ? onClose() : setIndex(index + 1))}
        onClose={onClose}
      />
    </div>,
    document.body,
  );
}

function TourCard(props: { box: Box | null; title: string; text: string; position: string; isFirst: boolean; isLast: boolean; onBack: () => void; onNext: () => void; onClose: () => void }) {
  const isPhone = window.innerWidth < 640;
  const style = isPhone ? undefined : cardPosition(props.box);
  return (
    <div
      className={isPhone ? "lf-tour-card fixed inset-x-3 bottom-3" : "lf-tour-card fixed"}
      style={style}
      role="document"
    >
      <div className="mb-1 flex items-start justify-between gap-3">
        <h2 className="text-lead font-bold">{props.title}</h2>
        <button type="button" aria-label="Close the walkthrough" onClick={props.onClose} className="-mr-1 -mt-1 rounded-md p-1 text-muted-foreground hover:bg-muted">
          <X aria-hidden className="h-4 w-4" />
        </button>
      </div>
      <p className="text-small text-muted-foreground">{props.text}</p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="lf-mono text-caption text-muted-foreground">{props.position}</span>
        <div className="flex gap-2">
          {!props.isFirst && <Button size="small" variant="ghost" onClick={props.onBack}>Back</Button>}
          <Button size="small" variant="primary" autoFocus onClick={props.onNext}>{props.isLast ? "Done" : "Next"}</Button>
        </div>
      </div>
    </div>
  );
}

/** Below the highlighted part if there's room, otherwise above it; centred when nothing is highlighted. */
function cardPosition(box: Box | null): React.CSSProperties {
  const width = Math.min(CARD_WIDTH, window.innerWidth - 24);
  if (!box) return { width, left: (window.innerWidth - width) / 2, top: window.innerHeight / 2 - 90 };
  const left = Math.min(Math.max(12, box.left + box.width / 2 - width / 2), window.innerWidth - width - 12);
  const roomBelow = window.innerHeight - (box.top + box.height);
  if (roomBelow > 200) return { width, left, top: box.top + box.height + GAP };
  if (box.top > 200) return { width, left, bottom: window.innerHeight - box.top + GAP };
  return { width, left: Math.min(window.innerWidth - width - 12, box.left + box.width + GAP), top: Math.max(12, box.top) };
}

/** The pointing hand that acts out the gesture over the highlighted part. */
function Hand({ gesture }: { gesture: "tap" | "drag" | "type" }) {
  return (
    <span className={`lf-tour-hand lf-tour-hand--${gesture}`} aria-hidden>
      <Pointer className="h-7 w-7 fill-white text-black drop-shadow" />
      {gesture === "type" && <span className="lf-tour-typing">Abc</span>}
    </span>
  );
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
