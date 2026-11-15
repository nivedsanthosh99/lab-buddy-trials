import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Columns3, Pencil, Rows3 } from "lucide-react";
import { useState } from "react";

import { storageApi, type LayoutSide } from "@/api/storage";
import type { ChildLayout, StorageNode } from "@/api/types";
import { useToast } from "@/components/feedback/toasts";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

import { STORAGE_TREE_KEY } from "../use-storage-tree";
import { EmptyCell } from "./empty-cell";
import { cellKey, gridSize, placeChildren, type Cell } from "./layout-grid";
import { LayoutCard } from "./layout-card";

type LayoutBuilderProps = {
  parent: StorageNode;
  children: StorageNode[];
  childrenOf: (parentId: number) => StorageNode[];
  canEdit: boolean;
};

/**
 * What's inside a location, drawn the way it really sits: shelves stacked,
 * racks side by side. While editing, drag a location to another place (or
 * onto another to swap them), and use + on any side to add an identical,
 * empty copy there.
 */
export function LayoutBuilder({ parent, children, childrenOf, canEdit }: LayoutBuilderProps) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

  const placed = placeChildren(children, parent.child_layout);
  const size = gridSize(placed, isEditing);
  const takenCells = new Set(placed.map((entry) => cellKey(entry.cell)));
  const freeCells: Cell[] = [];
  if (isEditing) {
    for (let row = 1; row <= size.rows; row += 1) {
      for (let column = 1; column <= size.columns; column += 1) {
        if (!takenCells.has(cellKey({ row, column }))) freeCells.push({ row, column });
      }
    }
  }

  // The tree holds every location's place; the page header holds the fill numbers.
  const refreshTree = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: STORAGE_TREE_KEY }),
      queryClient.invalidateQueries({ queryKey: ["storage-contents"] }),
    ]);
  const arrange = useMutation({
    mutationFn: (direction: ChildLayout) => storageApi.arrange(parent.id, direction),
    onSuccess: refreshTree,
  });
  const rearrange = useMutation({
    mutationFn: (cells: { id: number; row: number; column: number }[]) => storageApi.rearrange(parent.id, cells),
    onSettled: refreshTree,
  });
  const addCopy = useMutation({
    mutationFn: ({ node, side }: { node: StorageNode; side: LayoutSide }) => storageApi.copyBeside(node.id, side),
    onSuccess: (copy) => {
      void refreshTree();
      showToast({ title: `Added ${copy.name}`, message: "An empty copy, with the same racks and boxes inside.", tone: "success" });
    },
  });

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const nodeId = active.data.current?.nodeId as number | undefined;
    const from = active.data.current?.cell as Cell | undefined;
    const to = over?.data.current?.cell as Cell | undefined;
    if (!nodeId || !from || !to || cellKey(from) === cellKey(to)) return;
    const occupant = placed.find((entry) => cellKey(entry.cell) === cellKey(to));
    // Dropped on another location: the two swap places.
    const cells = [{ id: nodeId, ...to }, ...(occupant ? [{ id: occupant.node.id, ...from }] : [])];
    rearrange.mutate(cells);
  };

  const direction = parent.child_layout ?? "vertical";
  const isBusy = arrange.isPending || rearrange.isPending || addCopy.isPending;

  return (
    <div className="flex flex-col gap-3">
      {canEdit && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={isEditing ? "secondary" : "ghost"} data-tour="layout-edit" aria-pressed={isEditing} onClick={() => setIsEditing(!isEditing)}>
            <Pencil aria-hidden className="h-4 w-4" /> {isEditing ? "Done editing" : "Edit layout"}
          </Button>
          {isEditing && (
            <div role="group" aria-label="Line them up" className="flex items-center gap-1">
              <span className="mr-1 text-small text-muted-foreground">Line up:</span>
              <Button size="small" variant={direction === "vertical" ? "secondary" : "ghost"} aria-pressed={direction === "vertical"} disabled={isBusy} onClick={() => arrange.mutate("vertical")}>
                <Rows3 aria-hidden className="h-4 w-4" /> Top to bottom
              </Button>
              <Button size="small" variant={direction === "horizontal" ? "secondary" : "ghost"} aria-pressed={direction === "horizontal"} disabled={isBusy} onClick={() => arrange.mutate("horizontal")}>
                <Columns3 aria-hidden className="h-4 w-4" /> Side by side
              </Button>
            </div>
          )}
        </div>
      )}
      {isEditing && <p className="text-small text-muted-foreground">Drag ⋮⋮ to move a location (drop it on another to swap). Press + on any side to add an empty copy there.</p>}
      <ErrorMessage error={arrange.error ?? rearrange.error ?? addCopy.error} />

      {/* closestCenter: a location dropped near a place snaps to it. */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className={isEditing ? "overflow-x-auto p-4" : "overflow-x-auto p-2"}>
          <div
            // While editing, the gaps leave room for the + buttons on the edges.
            className={isEditing ? "grid gap-7" : "grid gap-2"}
            style={{
              gridTemplateRows: `repeat(${size.rows}, auto)`,
              // Each column only as wide as it needs to be (up to 14rem), not the whole screen.
              gridTemplateColumns: `repeat(${size.columns}, minmax(8rem, 14rem))`,
            }}
          >
            {placed.map(({ node, cell }) => (
              <LayoutCard key={node.id} node={node} cell={cell} inside={childrenOf(node.id)} isEditing={isEditing} isBusy={isBusy} onAddCopy={(source, side) => addCopy.mutate({ node: source, side })} />
            ))}
            {freeCells.map((cell) => <EmptyCell key={cellKey(cell)} cell={cell} />)}
          </div>
        </div>
      </DndContext>
    </div>
  );
}
