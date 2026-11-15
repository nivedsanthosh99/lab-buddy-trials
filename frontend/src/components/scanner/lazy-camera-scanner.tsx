import { lazy, Suspense } from "react";

import { Loading } from "@/components/ui/page";

// The barcode-reading library is large, so it's only downloaded when the camera is opened.
const CameraScanner = lazy(() => import("./camera-scanner").then((module) => ({ default: module.CameraScanner })));

export function LazyCameraScanner({ onScan }: { onScan: (scannedText: string) => void }) {
  return (
    <Suspense fallback={<Loading what="Starting the camera" />}>
      <CameraScanner onScan={onScan} />
    </Suspense>
  );
}
