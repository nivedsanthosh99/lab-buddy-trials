import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { Camera } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { Alert } from "@/components/ui/alert";

import { CameraControls, focusAtPoint, type CameraTrack } from "./camera-controls";

// The back camera on phones, at a resolution high enough for small cap codes.
// "zoom: true" asks for zoom control too: Chrome only offers zoom when asked for it.
const BACK_CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 }, zoom: true } as MediaTrackConstraints,
};

/**
 * Uses the phone or laptop camera to read QR codes, Data Matrix and barcodes.
 * If the live camera can't start, "Take a photo" opens the phone's own camera
 * app and reads the code from the picture instead.
 */
export function CameraScanner({ onScan }: { onScan: (scannedText: string) => void }) {
  const videoElement = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [photoProblem, setPhotoProblem] = useState<string | null>(null);
  // The running camera, for zoom, focus and light.
  const [track, setTrack] = useState<CameraTrack | null>(null);
  const latestOnScan = useRef(onScan);
  latestOnScan.current = onScan;

  useEffect(() => {
    const video = videoElement.current;
    if (!video) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setProblem("The live camera needs the app to be opened over https://. Use “Take a photo” below instead.");
      return;
    }

    const reader = new BrowserMultiFormatReader();
    let controls: IScannerControls | undefined;
    let isClosed = false;
    let lastText = "";

    reader
      .decodeFromConstraints(BACK_CAMERA, video, (result) => {
        const text = result?.getText();
        // The same code is seen many times a second; react to it once.
        if (text && text !== lastText) {
          lastText = text;
          latestOnScan.current(text);
        }
      })
      .then((startedControls) => {
        controls = startedControls;
        // Closed before the camera finished starting: release it straight away,
        // or the phone keeps it busy and the next attempt fails.
        if (isClosed) {
          startedControls.stop();
          return;
        }
        const stream = video.srcObject instanceof MediaStream ? video.srcObject : null;
        setTrack(stream?.getVideoTracks()[0] ?? null);
      })
      .catch((error: unknown) => { if (!isClosed) setProblem(describeCameraError(error)); });

    return () => {
      isClosed = true;
      controls?.stop();
    };
  }, []);

  const readPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const photo = event.target.files?.[0];
    event.target.value = "";
    if (!photo) return;
    setPhotoProblem(null);
    const photoUrl = URL.createObjectURL(photo);
    try {
      const result = await new BrowserMultiFormatReader().decodeFromImageUrl(photoUrl);
      latestOnScan.current(result.getText());
    } catch {
      setPhotoProblem("No code found in that photo. Hold the phone closer, keep the code flat and well lit, and try again.");
    } finally {
      URL.revokeObjectURL(photoUrl);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <video
        ref={videoElement}
        className="aspect-square w-full max-w-sm rounded-lg border border-border bg-black object-cover"
        muted
        playsInline
        autoPlay
        onClick={(event) => { if (track && videoElement.current) focusAtPoint(track, videoElement.current, event.clientX, event.clientY); }}
      />
      {problem && <Alert tone="error">{problem}</Alert>}
      {track && <CameraControls track={track} />}
      <label className="lf-button lf-button--secondary w-fit focus-within:outline focus-within:outline-[3px] focus-within:outline-[var(--lf-primary)]">
        <Camera aria-hidden className="h-4 w-4 shrink-0" /> Take a photo instead
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(event) => void readPhoto(event)} />
      </label>
      {photoProblem && <Alert tone="info">{photoProblem}</Alert>}
    </div>
  );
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
