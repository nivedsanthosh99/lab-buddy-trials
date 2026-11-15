import { useState } from "react";

import { itemsApi } from "@/api/items";
import { Dialog } from "@/components/ui/dialog";

/** The item's QR code (the same as on its label). Click to make it big enough to scan off the screen. */
export function QrBlock({ itemId, shortId }: { itemId: number; shortId: string }) {
  const [isEnlarged, setIsEnlarged] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setIsEnlarged(true)} className="flex flex-col items-center gap-1 rounded-md border border-border bg-white p-2" aria-label={`Show QR code for ${shortId} larger`}>
        <img src={itemsApi.qrCodeUrl(itemId)} alt="" className="h-[88px] w-[88px]" />
        <span className="lf-mono text-caption text-black">{shortId}</span>
      </button>
      <Dialog open={isEnlarged} onOpenChange={setIsEnlarged} title={`QR code · ${shortId}`} description="Scan this with a phone to open the item.">
        <img src={itemsApi.qrCodeUrl(itemId)} alt={`QR code for ${shortId}`} className="mx-auto h-60 w-60 rounded-md bg-white p-3" />
      </Dialog>
    </>
  );
}
