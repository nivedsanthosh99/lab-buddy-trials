import { useCallback, useEffect, useRef, useState } from "react";

import type { Point } from "./code-reader";

// The outline stays this long after the code was last seen.
const SHOWN_FOR_MS = 600;
const SEEN_GREEN = "#22c55e";

/** The corners of the code the camera last saw, cleared shortly after it's gone. */
export function useSeenCodeOutline() {
  const [seenCorners, setSeenCorners] = useState<Point[] | null>(null);
  const clearTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(clearTimer.current), []);

  const showSeenCode = useCallback((corners: Point[]) => {
    setSeenCorners(corners.length >= 2 ? corners : []);
    window.clearTimeout(clearTimer.current);
    clearTimer.current = window.setTimeout(() => setSeenCorners(null), SHOWN_FOR_MS);
  }, []);

  return { seenCorners, showSeenCode };
}

/** A green outline over the code on the live picture, so you can see the camera has read it. */
export function SeenCodeOutline({ corners }: { corners: Point[] }) {
  if (corners.length < 2) return null;
  // Some readers give only 2–3 points (corners or finder patterns): outline their bounding box.
  const shape = corners.length >= 4 ? corners : boundingBox(corners);
  const points = shape.map((corner) => `${corner.x},${corner.y}`).join(" ");
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
      <polygon points={points} fill={`${SEEN_GREEN}33`} stroke={SEEN_GREEN} strokeWidth={4} strokeLinejoin="round" />
    </svg>
  );
}

function boundingBox(corners: Point[]): Point[] {
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const padding = Math.max(8, (right - left) * 0.15);
  return [
    { x: left - padding, y: top - padding },
    { x: right + padding, y: top - padding },
    { x: right + padding, y: bottom + padding },
    { x: left - padding, y: bottom + padding },
  ];
}
