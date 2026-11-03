import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardPaste, FileText, Lock, Plus, Printer } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";

import { SampleId } from "@labfetch/ui";

import { apiDownload } from "@/api/http";
import { itemsApi } from "@/api/items";
import { storageApi } from "@/api/storage";
import type { SlotPosition } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Loading, PageHeader } from "@/components/ui/page";
import { usePermissions } from "@/features/auth/session";
import { ItemList } from "@/features/items/item-list";
import { openPdf } from "@/lib/download";
import { parseSlotName } from "@/lib/slots";

import { AddBoxesDialog } from "./add-boxes-dialog";
import { AddStorageDialog } from "./add-storage-dialog";
import { BoxGrid, BoxLegend } from "./box-grid";
import { PasteColumnDialog } from "./paste-column-dialog";
import { QuickAddPanel } from "./quick-add-panel";
import { kindLabel } from "./storage-labels";
import { useStorageTree } from "./use-storage-tree";
import { VisibilityDialog } from "./visibility-dialog";

type OpenDialog = "add-inside" | "add-boxes" | "paste" | "visibility" | null;

export function NodePage() {
  const nodeId = Number(useParams().nodeId);
  // ?found=B4 highlights a tube someone looked up (from search or an item page).
  const foundSlotName = useSearchParams()[0].get("found");
  const queryClient = useQueryClient();
  const permissions = usePermissions();
  const tree = useStorageTree();
  const contents = useQuery({ queryKey: ["storage-contents", nodeId], queryFn: () => storageApi.contents(nodeId) });
  const [selectedSlot, setSelectedSlot] = useState<SlotPosition | null>(null);
  const [colourBy, setColourBy] = useState<"none" | "type" | "owner">("none");
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["storage-contents", nodeId] });
  const moveItem = useMutation({
    mutationFn: ({ itemId, slot }: { itemId: number; slot: SlotPosition }) => itemsApi.act(itemId, "move", { storage_node: nodeId, ...slot }),
    onSettled: refresh,
  });

  if (contents.isPending) return <Loading />;
  if (contents.isError) return <ErrorMessage error={contents.error} />;

  const { node, breadcrumb, items, hidden_slots: hiddenSlots, next_free_slot: nextFreeSlot } = contents.data;
  const isBox = node.kind === "box" && !!node.rows;
  const children = tree.childrenOf(node.id);
  const canAddItems = permissions.hasAnywhere("items.add");
  const canEditStorage = permissions.hasAnywhere("storage.edit_containers") || permissions.hasAnywhere("storage.edit_units");

  // After saving a tube, jump to the next free slot (the grid refreshes first).
  const afterQuickAdd = async () => {
    const refreshed = await queryClient.fetchQuery({ queryKey: ["storage-contents", nodeId], queryFn: () => storageApi.contents(nodeId) });
    setSelectedSlot(refreshed.next_free_slot);
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 text-small text-muted-foreground">
        <Link to="/storage" className="hover:underline">Storage</Link>
        {breadcrumb.map((ancestor) => (
          <span key={ancestor.id}> › <Link to={`/storage/${ancestor.id}`} className="hover:underline">{ancestor.name}</Link></span>
        ))}
      </nav>
      <PageHeader
        title={node.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {kindLabel(node.kind)}
            {node.temperature_label && <Badge>{node.temperature_label}</Badge>}
            {node.capacity ? <Badge tone="info">{items.length + hiddenSlots.length} of {node.capacity} slots used</Badge> : null}
            {node.visibility !== "organization" && <Badge tone="warn"><Lock aria-hidden className="h-3 w-3" /> {node.visibility === "private" ? "Private" : "Some groups only"}</Badge>}
            <SampleId value={node.short_id ?? ""} />
          </span>
        }
        actions={
          <>
            {isBox && canAddItems && nextFreeSlot && (
              <Button variant="secondary" onClick={() => setOpenDialog("paste")}><ClipboardPaste aria-hidden className="h-4 w-4" /> Paste a column</Button>
            )}
            {!isBox && canEditStorage && node.kind !== "pouch" && (
              <>
                <Button variant="secondary" onClick={() => setOpenDialog("add-boxes")}><Plus aria-hidden className="h-4 w-4" /> Add boxes</Button>
                <Button variant="secondary" onClick={() => setOpenDialog("add-inside")}><Plus aria-hidden className="h-4 w-4" /> Add inside</Button>
              </>
            )}
            <Button variant="secondary" onClick={async () => openPdf(await apiDownload(storageApi.boxMapUrl(node.id)))}>
              <FileText aria-hidden className="h-4 w-4" /> Box map
            </Button>
            <Link to={`/labels?box=${node.id}`}><Button variant="secondary"><Printer aria-hidden className="h-4 w-4" /> Labels</Button></Link>
            {canEditStorage && <Button variant="ghost" onClick={() => setOpenDialog("visibility")}><Lock aria-hidden className="h-4 w-4" /> Privacy</Button>}
          </>
        }
      />

      {isBox ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <Card className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-small text-muted-foreground">Click an empty slot to add. Drag a tube to move it.</p>
              <label className="flex items-center gap-2 text-small">
                Colour by
                <Select className="w-32" value={colourBy} onChange={(event) => setColourBy(event.target.value as typeof colourBy)}>
                  <option value="none">Nothing</option>
                  <option value="type">Type</option>
                  <option value="owner">Owner</option>
                </Select>
              </label>
            </div>
            <BoxGrid
              box={node}
              items={items}
              hiddenSlots={hiddenSlots}
              foundSlot={selectedSlot ?? (foundSlotName ? parseSlotName(foundSlotName, node.rows ?? 0, node.columns ?? 0) : null)}
              colourBy={colourBy}
              onSelectEmptySlot={setSelectedSlot}
              onMoveItem={(itemId, slot) => moveItem.mutate({ itemId, slot })}
            />
            <BoxLegend items={items} colourBy={colourBy} />
            <ErrorMessage error={moveItem.error} />
          </Card>
          <div className="flex flex-col gap-4">
            {selectedSlot && canAddItems ? (
              <QuickAddPanel box={node} slot={selectedSlot} onSaved={afterQuickAdd} />
            ) : (
              <Card draft>
                <p className="text-small text-muted-foreground">{nextFreeSlot ? "Choose an empty slot to add a tube." : "This box is full."}</p>
                {nextFreeSlot && canAddItems && <Button variant="primary" className="mt-3" onClick={() => setSelectedSlot(nextFreeSlot)}>Start at the first free slot</Button>}
              </Card>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {children.length > 0 && (
            <section aria-label="Inside">
              <h2 className="mb-2 text-lead font-bold">Inside</h2>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {children.map((child) => (
                  <li key={child.id}>
                    {child.access === "full" ? (
                      <Link to={`/storage/${child.id}`} className="block rounded-lg border border-border bg-card p-3 hover:border-primary">
                        <span className="font-semibold">{child.name}</span>
                        <span className="block text-small text-muted-foreground">{kindLabel(child.kind)}{child.capacity ? ` · ${child.item_count}/${child.capacity}` : ""}</span>
                      </Link>
                    ) : (
                      <div className="rounded-lg border border-dashed border-input p-3 text-muted-foreground"><Lock aria-hidden className="mr-1 inline h-3.5 w-3.5" />{child.name} ({child.item_count} items)</div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {(items.length > 0 || node.kind === "pouch") && (
            <section aria-label="Items here">
              <h2 className="mb-2 text-lead font-bold">Items here</h2>
              <ItemList items={items} />
            </section>
          )}
        </div>
      )}

      <AddStorageDialog open={openDialog === "add-inside"} onOpenChange={(open) => setOpenDialog(open ? "add-inside" : null)} parentId={node.id} />
      <AddBoxesDialog parent={node} open={openDialog === "add-boxes"} onOpenChange={(open) => setOpenDialog(open ? "add-boxes" : null)} />
      <VisibilityDialog node={node} open={openDialog === "visibility"} onOpenChange={(open) => setOpenDialog(open ? "visibility" : null)} />
      {nextFreeSlot && (
        <PasteColumnDialog box={node} startSlot={selectedSlot ?? nextFreeSlot} open={openDialog === "paste"} onOpenChange={(open) => setOpenDialog(open ? "paste" : null)} onSaved={refresh} />
      )}
    </>
  );
}
