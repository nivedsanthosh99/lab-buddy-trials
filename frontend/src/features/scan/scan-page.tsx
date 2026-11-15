import { useMutation } from "@tanstack/react-query";
import { MonitorSmartphone } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";

import { scanningApi } from "@/api/scanning";
import type { ScanResult } from "@/api/types";
import { LazyCameraScanner } from "@/components/scanner/lazy-camera-scanner";
import { useOpenScannedCode } from "@/components/scanner/open-scanned-code";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page";

import { SendToComputerPanel, useSendToComputer } from "./live/send-to-computer";

/** Scan with the camera, a USB scanner (works on every page), or type a code. */
export function ScanPage() {
  const location = useLocation();
  const previousScan = location.state as { lastScan?: string; result?: ScanResult } | null;
  const openScannedCode = useOpenScannedCode();
  const [cameraIsOn, setCameraIsOn] = useState(false);
  const [typedCode, setTypedCode] = useState("");
  const [lastScan, setLastScan] = useState(previousScan?.lastScan ?? "");
  const [result, setResult] = useState<ScanResult | null>(previousScan?.result ?? null);
  const sender = useSendToComputer();

  const handleScan = async (scannedText: string) => {
    // A live list is open on the computer: send it there and keep scanning.
    if (sender.isSending) {
      sender.send.mutate(scannedText);
      return;
    }
    setLastScan(scannedText);
    setResult(await openScannedCode(scannedText));
  };
  const submit = (event: FormEvent) => { event.preventDefault(); if (typedCode.trim()) void handleScan(typedCode.trim()); };

  return (
    <>
      <PageHeader
        title="Scan"
        subtitle="Point the camera at a QR code or barcode. USB scanners work on any page."
        actions={<Link to="/scan/live" data-tour="scan-live-link"><Button variant="ghost"><MonitorSmartphone aria-hidden className="h-4 w-4" /> Live list on a computer</Button></Link>}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          {cameraIsOn ? <LazyCameraScanner onScan={(text) => void handleScan(text)} /> : <Button variant="primary" size="large" data-tour="scan-camera" onClick={() => setCameraIsOn(true)}>Use the camera</Button>}
          <SendToComputerPanel sender={sender} />
          <form onSubmit={submit} className="flex gap-2" data-tour="scan-type">
            <Input aria-label="Code" placeholder="Or type a code" value={typedCode} onChange={(event) => setTypedCode(event.target.value)} />
            <Button type="submit" variant="secondary">Look up</Button>
          </form>
        </Card>
        {result && <ScanOutcome scannedText={lastScan} result={result} />}
      </div>
    </>
  );
}

function ScanOutcome({ scannedText, result }: { scannedText: string; result: ScanResult }) {
  const addToQueue = useMutation({ mutationFn: () => scanningApi.addPendingScan({ scanned_text: scannedText }) });

  if (result.kind === "no_access") {
    return (
      <Alert tone="error">
        You don't have access to this.{result.owning_group_name ? ` Ask ${result.owning_group_name} for access.` : " Ask your lab admin for access."}
      </Alert>
    );
  }
  if (result.kind !== "unknown") return null;
  return (
    <Card draft className="flex flex-col gap-3">
      <p>LabFetch doesn't know <code className="rounded bg-muted px-1">{scannedText}</code> yet.</p>
      {addToQueue.isSuccess ? (
        <Alert tone="success">Saved to <Link className="underline" to="/pending">pending scans</Link>. Add the details later at your desk.</Alert>
      ) : (
        <Button size="large" onClick={() => addToQueue.mutate()} disabled={addToQueue.isPending}>Save it for later</Button>
      )}
      <ErrorMessage error={addToQueue.error} />
    </Card>
  );
}
