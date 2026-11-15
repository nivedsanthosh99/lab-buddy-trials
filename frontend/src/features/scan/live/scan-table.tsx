import { useMutation } from "@tanstack/react-query";
import { Copy, Lock, X } from "lucide-react";
import { Link } from "react-router";

import type { LiveScan } from "@/api/scanning";
import type { ItemStatus } from "@/api/types";
import { useToast } from "@/components/feedback/toasts";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/features/items/status-badge";
import { AddToQueueButton } from "@/features/labels/queue/add-to-queue";

/** The scans of a list, newest first. `onRemove` is left out for lists that can't change. */
export function ScanTable({ scans, onRemove, emptyText }: { scans: LiveScan[]; onRemove?: (scanId: number) => void; emptyText: string }) {
  if (scans.length === 0) {
    return <p className="rounded-md border border-dashed border-input p-6 text-center text-muted-foreground">{emptyText}</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr><th>Time</th><th>What</th><th>ID</th><th>Where</th><th>Status</th>{onRemove && <th aria-label="Remove" />}</tr>
        </thead>
        <tbody>
          {scans.map((scan, index) => (
            <tr key={scan.id} className={index === 0 && onRemove ? "animate-[panel-in_300ms_ease-out]" : undefined}>
              <td className="lf-mono whitespace-nowrap text-muted-foreground">{new Date(scan.scanned_at).toLocaleTimeString()}</td>
              <td><ScanWhat scan={scan} /></td>
              <td className="lf-mono">{scan.item?.short_id ?? scan.storage_node?.short_id ?? scan.scanned_text}</td>
              <td className="text-muted-foreground">{scan.item?.place ?? ""}</td>
              <td>{scan.item ? <StatusBadge status={scan.item.status as ItemStatus} /> : null}</td>
              {onRemove && (
                <td>
                  <button type="button" aria-label="Remove from the list" onClick={() => onRemove(scan.id)} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted">
                    <X aria-hidden className="h-4 w-4" />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Add every item to the label queue, or copy the list for Excel. */
export function ScanListActions({ scans }: { scans: LiveScan[] }) {
  const showToast = useToast();
  const itemIds = [...new Set(scans.flatMap((scan) => (scan.item ? [scan.item.id] : [])))];
  const copyList = useMutation({
    mutationFn: () => navigator.clipboard.writeText(["Time\tCode\tName\tID\tPlace", ...[...scans].reverse().map(describeAsLine)].join("\n")),
    onSuccess: () => showToast({ title: "Copied the list", message: "Paste it into Excel or a document." }),
  });
  return (
    <div className="flex flex-wrap gap-2">
      <AddToQueueButton itemIds={itemIds} label={`Add ${itemIds.length} to label queue`} />
      <Button disabled={scans.length === 0} onClick={() => copyList.mutate()}><Copy aria-hidden className="h-4 w-4" /> Copy list</Button>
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
