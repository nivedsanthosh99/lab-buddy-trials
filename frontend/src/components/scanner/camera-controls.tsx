import { Flashlight, Focus, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Zoom, focus and light for the live camera. Browsers only offer what the
 * camera supports (Chrome on Android offers most; iPhones offer zoom on
 * recent iOS), so each control appears only when it will work.
 */

type Range = { min: number; max: number; step?: number };

const STARTING_ZOOM = 2;

/** The parts of a camera's abilities used here; not all are in TypeScript's own types yet. */
type CameraAbilities = {
  zoom?: Range;
  focusMode?: string[];
  focusDistance?: Range;
  torch?: boolean;
};

type CameraSettings = { zoom?: number; focusMode?: string; focusDistance?: number; torch?: boolean };

export type CameraTrack = MediaStreamTrack;

function abilitiesOf(track: CameraTrack): CameraAbilities {
  try {
    return (track.getCapabilities?.() ?? {}) as CameraAbilities;
  } catch {
    return {};
  }
}

async function applyCameraSetting(track: CameraTrack, setting: Record<string, unknown>) {
  try {
    await track.applyConstraints({ advanced: [setting as MediaTrackConstraintSet] });
  } catch {
    // Some cameras report an ability and then refuse it; the picture just stays as it was.
  }
}

export function CameraControls({ track }: { track: CameraTrack }) {
  const abilities = abilitiesOf(track);
  const settings = track.getSettings() as CameraSettings;
  const [zoom, setZoom] = useState(settings.zoom ?? abilities.zoom?.min ?? 1);
  // Starts on auto focus when the camera has it (it is switched on below).
  const [focusMode, setFocusMode] = useState(abilities.focusMode?.includes("continuous") ? "continuous" : (settings.focusMode ?? ""));
  const [focusDistance, setFocusDistance] = useState(settings.focusDistance ?? abilities.focusDistance?.min ?? 0);
  const [isLightOn, setIsLightOn] = useState(!!settings.torch);

  const canZoom = !!abilities.zoom && abilities.zoom.max > abilities.zoom.min;
  const focusModes = abilities.focusMode ?? [];
  const canAutoFocus = focusModes.includes("continuous");
  const canFocusManually = focusModes.includes("manual") && !!abilities.focusDistance;
  const canFocusOnce = focusModes.includes("single-shot");

  // Small codes need the camera to focus close: start in continuous focus when offered.
  useEffect(() => {
    if (canAutoFocus) void applyCameraSetting(track, { focusMode: "continuous" });
  }, [track, canAutoFocus]);

  // Start at 2× where the camera offers it: phones can't focus closer than
  // about 10 cm, so zooming from a little further away is what gets small
  // vial codes sharp. On phones with a telephoto lens it switches to that lens.
  useEffect(() => {
    if (!abilities.zoom || abilities.zoom.max < STARTING_ZOOM || (settings.zoom ?? 1) >= STARTING_ZOOM) return;
    setZoom(STARTING_ZOOM);
    void applyCameraSetting(track, { zoom: STARTING_ZOOM });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  const changeZoom = (next: number) => {
    if (!abilities.zoom) return;
    const clamped = Math.min(abilities.zoom.max, Math.max(abilities.zoom.min, next));
    setZoom(clamped);
    void applyCameraSetting(track, { zoom: clamped });
  };
  const zoomStep = abilities.zoom ? Math.max(abilities.zoom.step ?? 0.1, (abilities.zoom.max - abilities.zoom.min) / 10) : 1;

  const chooseFocusMode = (mode: string) => {
    setFocusMode(mode);
    void applyCameraSetting(track, mode === "manual" ? { focusMode: "manual", focusDistance } : { focusMode: mode });
  };

  if (!canZoom && !canAutoFocus && !canFocusManually && !canFocusOnce && !abilities.torch) {
    return <p className="text-caption text-muted-foreground">This camera doesn't let the browser control zoom or focus. If the picture stays blurry, use “Take a photo”: the phone's own camera app focuses closer.</p>;
  }

  return (
    <div className="flex max-w-sm flex-col gap-3 rounded-lg border border-border bg-card p-3 text-small">
      {canZoom && abilities.zoom && (
        <div className="flex items-center gap-2">
          <Button size="small" variant="ghost" aria-label="Zoom out" onClick={() => changeZoom(zoom - zoomStep)}><ZoomOut aria-hidden className="h-4 w-4" /></Button>
          <label className="flex flex-1 items-center gap-2">
            <span className="sr-only">Zoom</span>
            <input
              type="range"
              className="flex-1 accent-[var(--lf-primary)]"
              min={abilities.zoom.min}
              max={abilities.zoom.max}
              step={abilities.zoom.step ?? 0.1}
              value={zoom}
              onChange={(event) => changeZoom(Number(event.target.value))}
            />
          </label>
          <Button size="small" variant="ghost" aria-label="Zoom in" onClick={() => changeZoom(zoom + zoomStep)}><ZoomIn aria-hidden className="h-4 w-4" /></Button>
          <span className="lf-mono w-12 text-right text-caption">{zoom.toFixed(1)}×</span>
        </div>
      )}

      {(canAutoFocus || canFocusManually || canFocusOnce) && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-muted-foreground">Focus</span>
            {canAutoFocus && (
              <Button size="small" variant={focusMode === "continuous" ? "secondary" : "ghost"} aria-pressed={focusMode === "continuous"} onClick={() => chooseFocusMode("continuous")}>Auto</Button>
            )}
            {canFocusManually && (
              <Button size="small" variant={focusMode === "manual" ? "secondary" : "ghost"} aria-pressed={focusMode === "manual"} onClick={() => chooseFocusMode("manual")}>Manual</Button>
            )}
            {canFocusOnce && (
              <Button size="small" variant="ghost" onClick={() => chooseFocusMode("single-shot")}><Focus aria-hidden className="h-4 w-4" /> Focus now</Button>
            )}
          </div>
          {focusMode === "manual" && abilities.focusDistance && (
            <label className="flex items-center gap-2">
              <span className="text-caption text-muted-foreground">Near</span>
              <input
                type="range"
                aria-label="Focus distance"
                className="flex-1 accent-[var(--lf-primary)]"
                min={abilities.focusDistance.min}
                max={abilities.focusDistance.max}
                step={abilities.focusDistance.step ?? 0.01}
                value={focusDistance}
                onChange={(event) => {
                  const distance = Number(event.target.value);
                  setFocusDistance(distance);
                  void applyCameraSetting(track, { focusMode: "manual", focusDistance: distance });
                }}
              />
              <span className="text-caption text-muted-foreground">Far</span>
            </label>
          )}
          {canFocusOnce && <p className="text-caption text-muted-foreground">Tip: tap the picture to focus on that spot.</p>}
        </div>
      )}

      {abilities.torch && (
        <Button
          size="small"
          variant={isLightOn ? "secondary" : "ghost"}
          aria-pressed={isLightOn}
          className="self-start"
          onClick={() => {
            setIsLightOn(!isLightOn);
            void applyCameraSetting(track, { torch: !isLightOn });
          }}
        >
          <Flashlight aria-hidden className="h-4 w-4" /> {isLightOn ? "Light on" : "Light"}
        </Button>
      )}
    </div>
  );
}

/** Focuses where the picture was tapped, on cameras that support it (Chrome on Android). */
export function focusAtPoint(track: CameraTrack, video: HTMLVideoElement, clientX: number, clientY: number) {
  const abilities = abilitiesOf(track);
  if (!abilities.focusMode?.includes("single-shot")) return;
  const box = video.getBoundingClientRect();
  const point = { x: (clientX - box.left) / box.width, y: (clientY - box.top) / box.height };
  void applyCameraSetting(track, { pointsOfInterest: [point], focusMode: "single-shot" });
}
