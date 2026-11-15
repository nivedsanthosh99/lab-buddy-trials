import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

import { dashboardApi } from "@/api/dashboard";
import { FillBar } from "@/components/data/fill-bar";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, Loading, PageHeader } from "@/components/ui/page";
import { usePermissions } from "@/features/auth/session";

import { AddStorageDialog } from "./add-storage-dialog";
import { kindLabel } from "./storage-labels";
import { StorageTable } from "./inside-section";
import { StorageTree } from "./storage-tree";
import { StorageViewSwitch, useStorageView } from "./storage-view-switch";
import { useStorageTree } from "./use-storage-tree";

/** All storage: one card per freezer, fridge or cabinet, or the same as a list or a tree. */
export function StoragePage() {
  const tree = useStorageTree();
  const permissions = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useStorageView();
  const [isAdding, setIsAdding] = useState(searchParams.get("add") === "storage");
  const units = useQuery({ queryKey: ["dashboard"], queryFn: dashboardApi.summary });
  const canAddUnits = permissions.hasLabWide("storage.edit_units");
  const boxCount = tree.nodes.filter((node) => node.kind === "box" && node.access === "full").length;

  const closeAddDialog = (open: boolean) => {
    setIsAdding(open);
    if (!open && searchParams.has("add")) setSearchParams({}, { replace: true });
  };

  return (
    <>
      <PageHeader
        title="Storage"
        meta={`${tree.topLevel.length} ${tree.topLevel.length === 1 ? "unit" : "units"} · ${boxCount} ${boxCount === 1 ? "box" : "boxes"}`}
        actions={canAddUnits && <Button variant="primary" data-tour="storage-add" onClick={() => setIsAdding(true)}><Plus aria-hidden className="h-4 w-4" /> Add storage</Button>}
      />
      {tree.isPending && <Loading />}
      <ErrorMessage error={tree.error} />
      {tree.isSuccess && tree.topLevel.length === 0 && (
        <EmptyState
          title="No storage yet"
          description={canAddUnits ? "Add your first freezer with “Add storage”. A ready-made layout takes under a minute." : "Ask an admin to add your lab's freezers."}
        />
      )}
      {tree.topLevel.length > 0 && (
        <div className="mb-3 flex justify-end">
          <StorageViewSwitch view={view} onChange={setView} />
        </div>
      )}
      {view === "list" && <StorageTable nodes={tree.topLevel} />}
      {view === "tree" && (
        <Card className="!p-2">
          <StorageTree nodes={tree.topLevel} childrenOf={tree.childrenOf} />
        </Card>
      )}
      <ul data-tour="storage-units" className={view === "layout" ? "grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-2" : "hidden"}>
        {tree.topLevel.filter((node) => node.access === "full").map((node) => {
          const tile = units.data?.storage_units.find((unit) => unit.id === node.id);
          return (
            <li key={node.id}>
              <Link to={`/storage/${node.id}`} className="flex flex-col gap-1 rounded-md border border-border bg-card px-3 py-2 shadow-[var(--lf-shadow-sm)] transition-shadow duration-[120ms] hover:shadow-[var(--lf-shadow-md)]">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-bold">{node.name}</span>
                  {node.temperature_label && <span className="lf-mono shrink-0 text-caption text-muted-foreground">{node.temperature_label}</span>}
                </span>
                <span className="lf-mono text-caption text-muted-foreground">
                  {node.short_id} · {kindLabel(node.kind)}{tile ? ` · ${tile.box_count} ${tile.box_count === 1 ? "box" : "boxes"} · ${tile.item_count} ${tile.item_count === 1 ? "item" : "items"}` : ""}
                </span>
                {tile && <FillBar used={tile.used} capacity={tile.capacity} />}
              </Link>
            </li>
          );
        })}
      </ul>
      <AddStorageDialog open={isAdding} onOpenChange={closeAddDialog} parentId={null} />
    </>
  );
}
