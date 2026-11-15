import { useNavigate } from "react-router";

import { scanningApi } from "@/api/scanning";

/** Looks up a scanned code and opens the matching page. */
export function useOpenScannedCode() {
  const navigate = useNavigate();
  return async (scannedText: string) => {
    const result = await scanningApi.resolve(scannedText);
    if (result.kind === "item") navigate(`/items/${result.id}`);
    else if (result.kind === "storage_node") navigate(`/storage/${result.id}`);
    else navigate("/scan", { state: { lastScan: scannedText, result } });
    return result;
  };
}
