import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

import { dashboardApi } from "@/api/dashboard";
import { FillBar } from "@/components/data/fill-bar";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState, Loading, PageHeader } from "@/components/ui/page";
import { usePermissions } from "@/features/auth/session";

import { AddStorageDialog } from "./add-storage-dialog";
import { kindLabel } from "./storage-labels";
import { StorageLayout } from "./storage-layout";
import { useStorageTree } from "./use-storage-tree";

/** All storage: the tree on the left, one card per freezer, fridge or shelf. */
export function StoragePage() {
  const tree = useStorageTree();
  const permissions = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isAdding, setIsAdding] = useState(searchParams.get("add") === "storage");
  const units = useQuery({ queryKey: ["dashboard"], queryFn: dashboardApi.summary });
  const canAddUnits = permissions.hasLabWide("storage.edit_units");
  const boxCount = tree.nodes.filter((node) => node.kind === "box" && node.access === "full").length;

  const closeAddDialog = (open: boolean) => {
    setIsAdding(open);
    if (!open && searchParams.has("add")) setSearchParams({}, { replace: true });
  };

  return (
    <StorageLayout>
      <PageHeader
        title="Storage"
        meta={`${tree.topLevel.length} ${tree.topLevel.length === 1 ? "unit" : "units"} · ${boxCount} ${boxCount === 1 ? "box" : "boxes"}`}
        actions={canAddUnits && <Button variant="primary" onClick={() => setIsAdding(true)}><Plus aria-hidden className="h-4 w-4" /> Add storage</Button>}
      />
      {tree.isPending && <Loading />}
      <ErrorMessage error={tree.error} />
      {tree.isSuccess && tree.topLevel.length === 0 && (
        <EmptyState
          title="No storage yet"
          description={canAddUnits ? "Add your first freezer with “Add storage”. A ready-made layout takes under a minute." : "Ask an admin to add your lab's freezers."}
        />
      )}
      <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
        {tree.topLevel.filter((node) => node.access === "full").map((node) => {
          const tile = units.data?.storage_units.find((unit) => unit.id === node.id);
          return (
            <li key={node.id}>
              <Link to={`/storage/${node.id}`} className="lf-card !gap-2 transition-[transform,box-shadow] duration-[120ms] hover:-translate-y-0.5 hover:shadow-[var(--lf-shadow-md)]">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-lead font-bold">{node.name}</span>
                  {node.temperature_label && <span className="lf-mono text-small text-muted-foreground">set {node.temperature_label}</span>}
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
    </StorageLayout>
  );
}
