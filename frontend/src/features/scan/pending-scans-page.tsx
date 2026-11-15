import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { scanningApi } from "@/api/scanning";
import type { PendingScan } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState, Loading, PageHeader } from "@/components/ui/page";
import { NewItemDialog } from "@/features/items/new-item-dialog";
import { formatDateTime } from "@/lib/format";

import { PendingScansTable } from "./pending-scans-table";

type View = "list" | "table";

/** Tubes scanned at the freezer that still need a name. Dashed: not saved as items yet. */
export function PendingScansPage() {
  const queryClient = useQueryClient();
  const pendingScans = useQuery({ queryKey: ["pending-scans"], queryFn: scanningApi.pendingScans });
  const [describing, setDescribing] = useState<PendingScan | null>(null);
  const [view, setView] = useState<View>("list");
  const scans = pendingScans.data?.results ?? [];
  const resolve = useMutation({
    mutationFn: ({ scanId, itemId }: { scanId: number; itemId: number | null }) => scanningApi.resolvePendingScan(scanId, itemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["pending-scans"] }),
  });

  return (
    <>
      <PageHeader
        title="Pending scans"
        subtitle="Scanned now, described later."
        meta={`${scans.length} waiting`}
        actions={
          scans.length > 0 && (
            <div role="group" aria-label="View" className="flex">
              <Button aria-pressed={view === "list"} variant={view === "list" ? "secondary" : "ghost"} className="!rounded-r-none" onClick={() => setView("list")}>One by one</Button>
              <Button aria-pressed={view === "table"} variant={view === "table" ? "secondary" : "ghost"} className="!rounded-l-none" onClick={() => setView("table")}>As a table</Button>
            </div>
          )
        }
      />
      {pendingScans.isPending && <Loading />}
      <ErrorMessage error={pendingScans.error ?? resolve.error} />
      {pendingScans.data?.results.length === 0 && <EmptyState title="Nothing waiting" description="Tubes you scan and save for later show up here." />}
      {view === "table" && scans.length > 0 && <PendingScansTable key={scans.map((scan) => scan.id).join(",")} scans={scans} />}
      <ul className={view === "table" ? "hidden" : "flex flex-col gap-2"}>
        {pendingScans.data?.results.map((scan) => (
          <li key={scan.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-input bg-card p-3">
            <div className="flex-1">
              <code className="font-semibold">{scan.scanned_text}</code>
              <p className="text-small text-muted-foreground">{scan.scanned_by_name} · {formatDateTime(scan.created_at)}{scan.storage_node_name ? ` · ${scan.storage_node_name}` : ""}</p>
            </div>
            <Button onClick={() => setDescribing(scan)}>Describe</Button>
            <Button variant="ghost" onClick={() => resolve.mutate({ scanId: scan.id, itemId: null })}>Dismiss</Button>
          </li>
        ))}
      </ul>
      {describing && (
        <NewItemDialog
          open
          onOpenChange={(open) => !open && setDescribing(null)}
          initialBarcode={describing.scanned_text}
          initialPlace={{ storageNodeId: describing.storage_node, slotText: "" }}
          onCreated={(item) => resolve.mutate({ scanId: describing.id, itemId: item.id })}
        />
      )}
    </>
  );
}
