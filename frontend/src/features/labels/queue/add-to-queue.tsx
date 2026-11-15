import { ChevronDown, Tag } from "lucide-react";

import type { StorageNode } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem } from "@/components/ui/menu";
import { usePermissions } from "@/features/auth/session";

import { useAddToLabelQueue } from "./use-label-queue";

type AddToQueueButtonProps = {
  itemIds: number[];
  variant?: "primary" | "secondary" | "ghost";
  size?: "small" | "normal";
  label?: string;
};

/** "Add to label queue" for one or more items. Hidden for people who can't print labels. */
export function AddToQueueButton({ itemIds, variant = "secondary", size = "normal", label }: AddToQueueButtonProps) {
  const canPrint = usePermissions().hasAnywhere("labels.print");
  const add = useAddToLabelQueue();
  if (!canPrint || itemIds.length === 0) return null;
  return (
    <Button variant={variant} size={size} disabled={add.isPending} onClick={() => add.mutate({ item_ids: itemIds })}>
      <Tag aria-hidden className="h-4 w-4" /> {label ?? (itemIds.length === 1 ? "Add to label queue" : `Add ${itemIds.length} to label queue`)}
    </Button>
  );
}

/** A checkbox for forms that create items: queue their labels straight away (see useQueueNewItems). */
export function QueueNewItemsCheckbox({ isOn, setIsOn }: { isOn: boolean; setIsOn: (isOn: boolean) => void }) {
  const canPrint = usePermissions().hasAnywhere("labels.print");
  if (!canPrint) return null;
  return (
    <label className="flex items-center gap-2 text-small">
      <input type="checkbox" className="h-4 w-4 accent-[var(--lf-primary)]" checked={isOn} onChange={(event) => setIsOn(event.target.checked)} />
      Add to the label queue
    </label>
  );
}

/** On a box or shelf page: queue a label for every item inside, or one for the location itself. */
export function QueueStorageLabelsMenu({ node, itemCount }: { node: StorageNode; itemCount: number }) {
  const canPrint = usePermissions().hasAnywhere("labels.print");
  const add = useAddToLabelQueue();
  if (!canPrint) return null;
  const isBox = node.kind === "box" || node.kind === "pouch";
  return (
    <Menu trigger={<Button variant="secondary" data-tour="labels-menu"><Tag aria-hidden className="h-4 w-4" /> Labels <ChevronDown aria-hidden className="h-4 w-4" /></Button>}>
      {isBox && itemCount > 0 && (
        <MenuItem onSelect={() => add.mutate({ whole_box: node.id })}>Add labels for all {itemCount} items to the queue</MenuItem>
      )}
      <MenuItem onSelect={() => add.mutate({ storage_node_ids: [node.id] })}>Add a label for “{node.name}” itself</MenuItem>
    </Menu>
  );
}
