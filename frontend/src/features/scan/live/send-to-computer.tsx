import { useMutation } from "@tanstack/react-query";
import { MonitorSmartphone } from "lucide-react";
import { useState } from "react";

import { liveScansApi, type LiveScan } from "@/api/scanning";
import { ErrorMessage } from "@/components/ui/alert";

import { useCurrentLiveList } from "./use-live-scan-list";

// The phone checks every so often whether a live list was started on the computer.
const CHECK_FOR_LIST_MS = 10_000;
const RECENT_SHOWN = 5;

/**
 * On the phone's Scan page: when the person has a live list open on a
 * computer, scans go there instead of opening each item.
 */
export function useSendToComputer() {
  const current = useCurrentLiveList(CHECK_FOR_LIST_MS);
  const [isOn, setIsOn] = useState(true);
  const [recent, setRecent] = useState<LiveScan[]>([]);
  const list = current.data?.list ?? null;
  const send = useMutation({
    mutationFn: (code: string) => liveScansApi.add(list!.id, code),
    onSuccess: ({ scan }) => {
      setRecent((shown) => [scan, ...shown].slice(0, RECENT_SHOWN));
      navigator.vibrate?.(60); // A buzz, so you know it went without looking.
    },
    onError: () => void current.refetch(),
  });
  const isSending = !!list?.is_open && isOn;
  return { list, isOn, setIsOn, isSending, send, recent };
}

export function SendToComputerPanel({ sender }: { sender: ReturnType<typeof useSendToComputer> }) {
  if (!sender.list?.is_open) return null;
  return (
    <div className="flex flex-col gap-2 rounded-md border border-[var(--lf-primary)] bg-card p-3 text-small">
      <label className="flex items-center gap-2 font-bold">
        <input type="checkbox" className="h-4 w-4 accent-[var(--lf-primary)]" checked={sender.isOn} onChange={(event) => sender.setIsOn(event.target.checked)} />
        <MonitorSmartphone aria-hidden className="h-4 w-4" /> Send scans to the live list on my computer
      </label>
      {sender.isOn && (
        <>
          <p className="text-muted-foreground">Keep scanning: each code goes to the list instead of opening here.</p>
          {sender.recent.length > 0 && (
            <ol className="flex flex-col gap-0.5">
              {sender.recent.map((scan) => (
                <li key={scan.id} className="flex justify-between gap-2">
                  <span className="truncate">✓ {scan.item?.name ?? scan.storage_node?.name ?? (scan.kind === "no_access" ? "No access" : `Unknown code ${scan.scanned_text}`)}</span>
                  <span className="lf-mono text-caption text-muted-foreground">{new Date(scan.scanned_at).toLocaleTimeString()}</span>
                </li>
              ))}
            </ol>
          )}
          <ErrorMessage error={sender.send.error} />
        </>
      )}
    </div>
  );
}
