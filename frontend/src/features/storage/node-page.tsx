import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ClipboardPaste, FileText, Lock, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";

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
import { ItemSidePanel } from "@/features/items/item-side-panel";
import { openPdf } from "@/lib/download";
import { parseSlotName } from "@/lib/slots";

import { AddBoxesDialog } from "./add-boxes-dialog";
import { AddStorageDialog } from "./add-storage-dialog";
import { BoxGrid, BoxLegend } from "./box-grid";
import { InsideSection } from "./inside-section";
import { QueueStorageLabelsMenu } from "@/features/labels/queue/add-to-queue";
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
  const [openItemId, setOpenItemId] = useState<number | null>(null);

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

  const parent = breadcrumb.at(-1);
  const parentLink = parent ? { to: `/storage/${parent.id}`, name: parent.name } : { to: "/storage", name: "all storage" };

  // After saving a tube, jump to the next free slot (the grid refreshes first).
  const afterQuickAdd = async () => {
    const refreshed = await queryClient.fetchQuery({ queryKey: ["storage-contents", nodeId], queryFn: () => storageApi.contents(nodeId) });
    setSelectedSlot(refreshed.next_free_slot);
  };

  return (
    <>
      <PageHeader
        title={node.name}
        above={
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {/* One clear step up, to the location this one is in. */}
            <Link
              to={parentLink.to}
              data-tour="storage-back"
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-small font-bold text-foreground hover:bg-muted"
            >
              <ChevronLeft aria-hidden className="h-4 w-4" /> Back to {parentLink.name}
            </Link>
            <span>
            <Link to="/storage" className="hover:underline">All storage</Link>
            {breadcrumb.map((ancestor) => (
              <span key={ancestor.id}> <span className="text-input">/</span> <Link to={`/storage/${ancestor.id}`} className="hover:underline">{ancestor.name}</Link></span>
            ))}
            </span>
          </nav>
        }
        meta={[
          node.short_id,
          kindLabel(node.kind),
          node.temperature_label && `set ${node.temperature_label}`,
          node.capacity
            ? `${items.length + hiddenSlots.length} / ${node.capacity} filled`
            : node.total_capacity
              ? `${node.total_used} / ${node.total_capacity} slots filled · ${node.total_items} items`
              : `${node.total_items ?? items.length} items`,
          node.rows && node.columns ? `${node.rows} × ${node.columns}` : null,
        ].filter(Boolean).join(" · ")}
        subtitle={
          node.visibility !== "organization" ? (
            <Badge tone="warn"><Lock aria-hidden className="h-3 w-3" /> {node.visibility === "private" ? "Private" : "Some groups only"}</Badge>
          ) : undefined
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
            <QueueStorageLabelsMenu node={node} itemCount={items.length} />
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
            <div data-tour="box-grid">
            <BoxGrid
              box={node}
              items={items}
              hiddenSlots={hiddenSlots}
              foundSlot={selectedSlot ?? (foundSlotName ? parseSlotName(foundSlotName, node.rows ?? 0, node.columns ?? 0) : null)}
              colourBy={colourBy}
              onSelectEmptySlot={setSelectedSlot}
              onMoveItem={(itemId, slot) => moveItem.mutate({ itemId, slot })}
              onOpenItem={(item) => { setSelectedSlot(null); setOpenItemId(item.id); }}
            />
            </div>
            <BoxLegend items={items} colourBy={colourBy} />
            <ErrorMessage error={moveItem.error} />
          </Card>
          <div className="flex flex-col gap-4">
            {selectedSlot && canAddItems ? (
              <div data-tour="quick-add"><QuickAddPanel box={node} slot={selectedSlot} onSaved={afterQuickAdd} /></div>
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
          {children.length > 0 && <InsideSection parent={tree.nodes.find((treeNode) => treeNode.id === node.id) ?? node} children={children} childrenOf={tree.childrenOf} canEdit={canEditStorage} />}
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
      {openItemId !== null && <ItemSidePanel itemId={openItemId} onClose={() => setOpenItemId(null)} />}
    </>
  );
}
