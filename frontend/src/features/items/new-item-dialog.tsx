import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { itemsApi } from "@/api/items";
import { storageApi } from "@/api/storage";
import type { ItemDetail } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { QueueNewItemsCheckbox } from "@/features/labels/queue/add-to-queue";
import { useQueueNewItems } from "@/features/labels/queue/use-label-queue";
import { ContainerPicker, resolveChosenSlot, type ChosenPlace } from "@/features/storage/container-picker";

import { useItemTypes } from "./use-item-types";

type NewItemDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialBarcode?: string;
  initialPlace?: ChosenPlace;
  onCreated: (item: ItemDetail) => void;
};

/** Add one item from anywhere (used to describe a pending scan). */
export function NewItemDialog({ open, onOpenChange, initialBarcode = "", initialPlace, onCreated }: NewItemDialogProps) {
  const queryClient = useQueryClient();
  const itemTypes = useItemTypes();
  const [name, setName] = useState("");
  const [itemTypeId, setItemTypeId] = useState("");
  const [barcode, setBarcode] = useState(initialBarcode);
  const [place, setPlace] = useState<ChosenPlace>(initialPlace ?? { storageNodeId: null, slotText: "" });
  const labelQueue = useQueueNewItems();

  const create = useMutation({
    mutationFn: async () => {
      const contents = place.storageNodeId
        ? await queryClient.fetchQuery({ queryKey: ["storage-contents", place.storageNodeId], queryFn: () => storageApi.contents(place.storageNodeId!) })
        : null;
      const slot = resolveChosenSlot(place, contents?.node.rows, contents?.node.columns, contents?.next_free_slot);
      return itemsApi.create({
        name, external_barcode: barcode, item_type: itemTypeId ? Number(itemTypeId) : null,
        storage_node: place.storageNodeId, slot_row: slot?.slot_row ?? null, slot_column: slot?.slot_column ?? null,
      });
    },
    onSuccess: (item) => {
      labelQueue.queueNewItems([item.id]);
      onCreated(item);
      onOpenChange(false);
    },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); create.mutate(); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Add an item">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Name"><Input autoFocus required value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Type" optional>
          <Select value={itemTypeId} onChange={(event) => setItemTypeId(event.target.value)}>
            <option value="">No type</option>
            {itemTypes.data?.map((itemType) => <option key={itemType.id} value={itemType.id}>{itemType.name}</option>)}
          </Select>
        </Field>
        <Field label="Barcode on the tube" optional><Input value={barcode} onChange={(event) => setBarcode(event.target.value)} /></Field>
        <ContainerPicker value={place} onChange={setPlace} label="Where" allowNone />
        <QueueNewItemsCheckbox isOn={labelQueue.isOn} setIsOn={labelQueue.setIsOn} />
        <ErrorMessage error={create.error} />
        <Button variant="primary" type="submit" disabled={create.isPending}>Add</Button>
      </form>
    </Dialog>
  );
}
