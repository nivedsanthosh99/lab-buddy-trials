import { Camera } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Select } from "@/components/ui/input";
import { cn } from "@/lib/cn";

import { CameraControls, focusAtPoint, type CameraTrack } from "./camera-controls";
import { createCodeReader, type CodeReader } from "./code-reader";
import { cornersOnScreen, GUIDE_BOX_SHARE, grabFrame } from "./frame-grabber";
import { SeenCodeOutline, useSeenCodeOutline } from "./seen-code-outline";
import { readCodeFromPhoto } from "./read-photo";

// Time between decoding attempts. Only the JavaScript reader is slow enough to need more.
const FAST_INTERVAL_MS = 60;
const SLOW_INTERVAL_MS = 100;
// One attempt in this many looks at the whole picture, not just the guide box.
const WHOLE_PICTURE_EVERY = 4;
// How much of the picture each reader gets: the fast readers can use more detail.
const FAST_DECODE_SIDE = 1280;
const SLOW_DECODE_SIDE = 720;
const CAMERA_CHOICE_KEY = "labfetch.scanner-camera";

/**
 * Uses the phone or laptop camera to read QR codes, Data Matrix and barcodes.
 * Hold the code inside the guide box. If the live camera can't start, "Take a
 * photo" opens the phone's own camera app and reads the code from the picture.
 */
export function CameraScanner({ onScan }: { onScan: (scannedText: string) => void }) {
  const videoElement = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [photoProblem, setPhotoProblem] = useState<string | null>(null);
  const [track, setTrack] = useState<CameraTrack | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [cameraId, setCameraId] = useState<string | null>(() => readSavedCamera());
  const [readerName, setReaderName] = useState("");
  const [streamSize, setStreamSize] = useState("");
  const [isTakingSharpPhoto, setIsTakingSharpPhoto] = useState(false);
  const { seenCorners, showSeenCode } = useSeenCodeOutline();
  const latestOnScan = useRef(onScan);
  latestOnScan.current = onScan;

  useEffect(() => {
    const video = videoElement.current;
    if (!video) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setProblem("The live camera needs the app to be opened over https://. Use “Take a photo” below instead.");
      return;
    }

    let isClosed = false;
    let stream: MediaStream | null = null;
    let timer: number | undefined;

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia(cameraConstraints(cameraId));
      } catch (error) {
        // A remembered camera that is gone: fall back to any back camera.
        if (cameraId) {
          rememberCamera(null);
          setCameraId(null);
          return;
        }
        if (!isClosed) setProblem(describeCameraError(error));
        return;
      }
      if (isClosed) {
        stream.getTracks().forEach((cameraTrack) => cameraTrack.stop());
        return;
      }
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      setProblem(null);
      setTrack(stream.getVideoTracks()[0] ?? null);
      setStreamSize(`${video.videoWidth}×${video.videoHeight}`);
      // Camera names are only shown once permission is given.
      const devices = await navigator.mediaDevices.enumerateDevices();
      if (!isClosed) setCameras(devices.filter((device) => device.kind === "videoinput"));

      const reader = await createCodeReader();
      if (isClosed) return;
      setReaderName(reader.name);
      scanLoop(reader);
    };

    const scanLoop = (reader: CodeReader) => {
      const picture = document.createElement("canvas");
      const isSlowReader = reader.name.startsWith("ZXing (JavaScript)");
      const interval = isSlowReader ? SLOW_INTERVAL_MS : FAST_INTERVAL_MS;
      const largestSide = isSlowReader ? SLOW_DECODE_SIDE : FAST_DECODE_SIDE;
      let attempt = 0;
      let lastText = "";
      const tryOnce = async () => {
        if (isClosed) return;
        // Nothing to read while the page is hidden; save the battery.
        const source = document.hidden ? null : grabFrame(video, picture, attempt % WHOLE_PICTURE_EVERY === WHOLE_PICTURE_EVERY - 1, largestSide);
        if (source) {
          const found = await reader.read(picture);
          if (found && !isClosed) {
            // Outline it in green every time it's seen, so you know the camera has it.
            showSeenCode(cornersOnScreen(found.corners, source, video));
            // The same code is seen many times a second; react to it once.
            if (found.text !== lastText) {
              lastText = found.text;
              navigator.vibrate?.(40);
              latestOnScan.current(found.text);
            }
          }
        }
        attempt += 1;
        timer = window.setTimeout(() => void tryOnce(), interval);
      };
      void tryOnce();
    };

    void start();
    return () => {
      isClosed = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((cameraTrack) => cameraTrack.stop());
      setTrack(null);
    };
  }, [cameraId]);

  const chooseCamera = (deviceId: string) => {
    rememberCamera(deviceId || null);
    setCameraId(deviceId || null);
  };

  const readPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const photo = event.target.files?.[0];
    event.target.value = "";
    if (photo) await readPicture(photo);
  };

  // A full-resolution still from the live camera, focused like a real photo (Chrome on Android).
  const takeSharpPhoto = async () => {
    if (!track) return;
    setIsTakingSharpPhoto(true);
    const photo = await takeStillPhoto(track);
    setIsTakingSharpPhoto(false);
    if (photo) await readPicture(photo);
    else setPhotoProblem("This phone couldn't take a still photo here. Use “Take a photo instead”.");
  };

  const readPicture = async (photo: Blob) => {
    setPhotoProblem(null);
    const text = await readCodeFromPhoto(photo);
    if (text) latestOnScan.current(text);
    else setPhotoProblem("No code found in that photo. Keep the code flat, well lit and sharp (tap to focus before taking it), and try again.");
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="relative w-full max-w-sm overflow-hidden rounded-lg">
        <video
          ref={videoElement}
          className="aspect-square w-full rounded-lg border border-border bg-black object-cover"
          muted
          playsInline
          autoPlay
          onClick={(event) => { if (track && videoElement.current) focusAtPoint(track, videoElement.current, event.clientX, event.clientY); }}
        />
        {/* The guide box: the part of the picture that is read most often. It turns green when a code is seen. */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border-2 shadow-[0_0_0_9999px_rgb(0_0_0/.25)] transition-colors duration-150",
            seenCorners ? "border-[#22c55e]" : "border-white/90",
          )}
          style={{ width: `${GUIDE_BOX_SHARE * 100}%`, height: `${GUIDE_BOX_SHARE * 100}%` }}
        />
        {seenCorners && <SeenCodeOutline corners={seenCorners} />}
      </div>
      {track && (
        <p className="text-caption text-muted-foreground">
          Hold the code in the box, about 10–15 cm away, and zoom in rather than moving closer: phone cameras can't focus nearer. Tap the picture to focus.
        </p>
      )}
      {problem && <Alert tone="error">{problem}</Alert>}
      {cameras.length > 1 && (
        <label className="flex max-w-sm items-center gap-2 text-small">
          <span className="shrink-0">Camera</span>
          <Select value={cameraId ?? ""} onChange={(event) => chooseCamera(event.target.value)}>
            <option value="">Back camera (automatic)</option>
            {cameras.map((camera, index) => <option key={camera.deviceId} value={camera.deviceId}>{camera.label || `Camera ${index + 1}`}</option>)}
          </Select>
        </label>
      )}
      {track && <CameraControls key={track.id} track={track} />}
      {track && canTakeStillPhotos() && (
        <button type="button" className="lf-button lf-button--secondary w-fit" disabled={isTakingSharpPhoto} onClick={() => void takeSharpPhoto()}>
          <Camera aria-hidden className="h-4 w-4 shrink-0" /> {isTakingSharpPhoto ? "Taking photo…" : "Take a sharp photo"}
        </button>
      )}
      <label className="lf-button lf-button--secondary w-fit focus-within:outline focus-within:outline-[3px] focus-within:outline-[var(--lf-primary)]">
        <Camera aria-hidden className="h-4 w-4 shrink-0" /> Take a photo instead
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(event) => void readPhoto(event)} />
      </label>
      {photoProblem && <Alert tone="info">{photoProblem}</Alert>}
      {readerName && <p className="text-caption text-muted-foreground">Reading with {readerName}{streamSize ? ` · camera picture ${streamSize}` : ""}.</p>}
    </div>
  );
}

// The back camera on phones, sharp enough for small vial codes. "zoom: true"
// asks for zoom control too: Chrome only offers zoom when asked for it.
function cameraConstraints(deviceId: string | null): MediaStreamConstraints {
  // As sharp as the phone will stream (often 4K); it picks the nearest it supports.
  const size = { width: { ideal: 3840 }, height: { ideal: 2160 } };
  const which = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: "environment" } };
  // "zoom" isn't in TypeScript's camera types yet.
  const video: MediaTrackConstraints & { zoom?: boolean } = { ...which, ...size, zoom: true };
  return { audio: false, video };
}

function readSavedCamera(): string | null {
  try {
    return window.localStorage.getItem(CAMERA_CHOICE_KEY);
  } catch {
    return null;
  }
}

function rememberCamera(deviceId: string | null) {
  try {
    if (deviceId) window.localStorage.setItem(CAMERA_CHOICE_KEY, deviceId);
    else window.localStorage.removeItem(CAMERA_CHOICE_KEY);
  } catch {
    // Not remembered; the choice lasts until reload.
  }
}

/** Turns the browser's camera error into something a person can act on. */
function describeCameraError(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera access was refused. Allow the camera for this site in the browser's settings (the icon next to the address), then reload. Or use “Take a photo”.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device. Use “Take a photo” or a USB scanner.";
  if (name === "NotReadableError" || name === "AbortError") {
    return "The camera is busy. Close other apps or tabs that use it, then try again. Or use “Take a photo”.";
  }
  return `The camera couldn't be opened${error instanceof Error && error.message ? ` (${error.message})` : ""}. Use “Take a photo” or a USB scanner.`;
}

/** ImageCapture: full-resolution stills from the live camera. Chrome on Android has it; Safari doesn't. */
type StillCamera = { takePhoto: () => Promise<Blob> };
type StillCameraClass = new (track: MediaStreamTrack) => StillCamera;

function stillCameraClass(): StillCameraClass | undefined {
  return (window as unknown as { ImageCapture?: StillCameraClass }).ImageCapture;
}

function canTakeStillPhotos() {
  return !!stillCameraClass();
}

async function takeStillPhoto(track: MediaStreamTrack): Promise<Blob | null> {
  const StillCamera = stillCameraClass();
  if (!StillCamera) return null;
  try {
    return await new StillCamera(track).takePhoto();
  } catch {
    return null;
  }
}
