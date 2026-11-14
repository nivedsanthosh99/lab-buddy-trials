import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Lock, MonitorSmartphone, X } from "lucide-react";
import { Link } from "react-router";

import { liveScansApi, type LiveScan } from "@/api/scanning";
import type { ItemStatus } from "@/api/types";
import { useToast } from "@/components/feedback/toasts";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Loading, PageHeader } from "@/components/ui/page";
import { StatusBadge } from "@/features/items/status-badge";
import { AddToQueueButton } from "@/features/labels/queue/add-to-queue";

import { CURRENT_LIVE_LIST_KEY, useCurrentLiveList, useLiveScans, useStartLiveList } from "./use-live-scan-list";

/**
 * On the computer: a list that fills up live as you scan with your phone.
 * The phone, signed in to the same account, sends everything it scans here
 * while the list is open.
 */
export function LiveScanPage() {
  const current = useCurrentLiveList();
  const start = useStartLiveList();
  const listId = current.data?.list?.id ?? null;

  if (current.isPending) return <Loading />;
  return (
    <>
      <PageHeader
        title="Live scan list"
        subtitle="Scan with your phone; each code appears here within a second or two."
        actions={!listId && <Button variant="primary" disabled={start.isPending} onClick={() => start.mutate()}><MonitorSmartphone aria-hidden className="h-4 w-4" /> Start a live list</Button>}
      />
      <ErrorMessage error={current.error ?? start.error} />
      {listId ? <OpenList listId={listId} onRestart={() => start.mutate()} /> : <HowItWorks />}
    </>
  );
}

function HowItWorks() {
  return (
    <Card className="max-w-2xl">
      <ol className="flex list-decimal flex-col gap-2 pl-5">
        <li>Press <strong>Start a live list</strong> here.</li>
        <li>On your phone, open LabFetch's <strong>Scan</strong> page, signed in as you. It sends scans to this list automatically.</li>
        <li>Scan tubes, boxes or anything else. They appear here, newest at the top.</li>
      </ol>
      <p className="text-small text-muted-foreground">Only you can see your list. Starting a new list ends the old one; a list also ends by itself after 12 hours.</p>
    </Card>
  );
}

function OpenList({ listId, onRestart }: { listId: number; onRestart: () => void }) {
  const showToast = useToast();
  const queryClient = useQueryClient();
  const { scans, list, error, forget } = useLiveScans(listId);
  const remove = useMutation({
    mutationFn: (scanId: number) => liveScansApi.remove(listId, scanId),
    onSuccess: (_, scanId) => forget(scanId),
  });
  const end = useMutation({ mutationFn: () => liveScansApi.end(listId), onSuccess: () => queryClient.invalidateQueries({ queryKey: CURRENT_LIVE_LIST_KEY }) });

  const itemIds = [...new Set(scans.flatMap((scan) => (scan.item ? [scan.item.id] : [])))];
  const copyList = async () => {
    const lines = ["Time\tCode\tName\tID\tPlace", ...[...scans].reverse().map(describeAsLine)];
    await navigator.clipboard.writeText(lines.join("\n"));
    showToast({ title: "Copied the list", message: "Paste it into Excel or a document." });
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <Card className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{scans.length} scanned</CardTitle>
          <div className="flex flex-wrap gap-2">
            <AddToQueueButton itemIds={itemIds} label={`Add ${itemIds.length} to label queue`} />
            <Button disabled={scans.length === 0} onClick={() => void copyList()}><Copy aria-hidden className="h-4 w-4" /> Copy list</Button>
          </div>
        </div>
        <ErrorMessage error={error ?? remove.error} />
        {scans.length === 0 ? (
          <p className="rounded-md border border-dashed border-input p-6 text-center text-muted-foreground">Waiting for your phone… Scan something and it appears here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr><th>Time</th><th>What</th><th>ID</th><th>Where</th><th>Status</th><th aria-label="Remove" /></tr>
              </thead>
              <tbody>
                {scans.map((scan, index) => (
                  <tr key={scan.id} className={index === 0 ? "animate-[panel-in_300ms_ease-out]" : undefined}>
                    <td className="lf-mono whitespace-nowrap text-muted-foreground">{new Date(scan.scanned_at).toLocaleTimeString()}</td>
                    <td><ScanWhat scan={scan} /></td>
                    <td className="lf-mono">{scan.item?.short_id ?? scan.storage_node?.short_id ?? scan.scanned_text}</td>
                    <td className="text-muted-foreground">{scan.item?.place ?? ""}</td>
                    <td>{scan.item ? <StatusBadge status={scan.item.status as ItemStatus} /> : null}</td>
                    <td>
                      <button type="button" aria-label="Remove from the list" onClick={() => remove.mutate(scan.id)} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted">
                        <X aria-hidden className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex flex-col gap-5">
        <Card className="flex flex-col items-center gap-2 text-center">
          <CardTitle>On your phone</CardTitle>
          <img src={liveScansApi.phoneLinkQrUrl} alt="QR code that opens LabFetch's scan page" className="h-36 w-36" />
          <p className="text-small text-muted-foreground">Open LabFetch's <strong>Scan</strong> page (or scan this). While this list is open, the phone sends every code here.</p>
        </Card>
        <Card className="flex flex-col gap-2">
          <p className="text-small text-muted-foreground">Started {list ? new Date(list.started_at).toLocaleTimeString() : ""}. Only you can see it.</p>
          <Button onClick={onRestart}>Start a new list</Button>
          <Button variant="ghost" disabled={end.isPending} onClick={() => end.mutate()}>End this list</Button>
        </Card>
      </div>
    </div>
  );
}

function ScanWhat({ scan }: { scan: LiveScan }) {
  if (scan.item) {
    return (
      <span className="flex flex-col">
        <Link to={`/items/${scan.item.id}`} className="font-bold text-foreground hover:underline">{scan.item.name}</Link>
        {scan.item.type_name && <span className="text-caption text-muted-foreground">{scan.item.type_name}</span>}
      </span>
    );
  }
  if (scan.storage_node) return <Link to={`/storage/${scan.storage_node.id}`} className="font-bold text-foreground hover:underline">{scan.storage_node.name}</Link>;
  if (scan.kind === "no_access") {
    return <span className="text-muted-foreground"><Lock aria-hidden className="mr-1 inline h-3.5 w-3.5" />No access{scan.owning_group_name ? ` (ask ${scan.owning_group_name})` : ""}</span>;
  }
  return <span className="text-muted-foreground">Not in LabFetch</span>;
}

function describeAsLine(scan: LiveScan): string {
  const name = scan.item?.name ?? scan.storage_node?.name ?? (scan.kind === "no_access" ? "No access" : "Not in LabFetch");
  const shortId = scan.item?.short_id ?? scan.storage_node?.short_id ?? "";
  return [new Date(scan.scanned_at).toLocaleTimeString(), scan.scanned_text, name, shortId, scan.item?.place ?? ""].map(safeForSpreadsheet).join("\t");
}

/**
 * A scanned code can say anything. Pasted into Excel, text starting with
 * = + - or @ would run as a formula, so it gets a leading apostrophe
 * (Excel shows the text as typed). Tabs and line breaks would split cells.
 */
function safeForSpreadsheet(text: string): string {
  const oneLine = text.replace(/[\t\r\n]+/g, " ");
  return /^[=+\-@]/.test(oneLine) ? `'${oneLine}` : oneLine;
}
