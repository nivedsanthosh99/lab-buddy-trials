import { useEffect, useRef } from "react";
import { useParams } from "react-router";

import { useOpenScannedCode } from "@/components/scanner/open-scanned-code";
import { Loading } from "@/components/ui/page";

/** /q/<id> is what label QR codes point to. It opens the item or box (if you have access). */
export function QrLinkPage() {
  const { code = "" } = useParams();
  const openScannedCode = useOpenScannedCode();
  const hasStarted = useRef(false);
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    void openScannedCode(code);
  }, [code, openScannedCode]);
  return <Loading what="Opening" />;
}
