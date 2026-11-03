import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { useEffect, useRef, useState } from "react";

import { Alert } from "@/components/ui/alert";

/** Uses the phone or laptop camera to read QR codes and barcodes. */
export function CameraScanner({ onScan }: { onScan: (scannedText: string) => void }) {
  const videoElement = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const latestOnScan = useRef(onScan);
  latestOnScan.current = onScan;

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    let controls: IScannerControls | undefined;
    let lastText = "";

    if (!videoElement.current) return;
    reader
      .decodeFromVideoDevice(undefined, videoElement.current, (result) => {
        const text = result?.getText();
        // The same code is seen many times a second; react to it once.
        if (text && text !== lastText) {
          lastText = text;
          latestOnScan.current(text);
        }
      })
      .then((startedControls) => { controls = startedControls; })
      .catch(() => setProblem("The camera couldn't be opened. Allow camera access, or use a USB scanner."));

    return () => controls?.stop();
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <video ref={videoElement} className="aspect-square w-full max-w-sm rounded-lg border border-border bg-black object-cover" muted playsInline />
      {problem && <Alert tone="error">{problem}</Alert>}
    </div>
  );
}
