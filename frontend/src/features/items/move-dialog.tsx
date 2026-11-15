import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { itemsApi } from "@/api/items";
import { storageApi } from "@/api/storage";
import type { ItemDetail } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ContainerPicker, resolveChosenSlot, type ChosenPlace } from "@/features/storage/container-picker";

import { useItemUpdated } from "./use-item";

export function MoveDialog({ item, open, onOpenChange }: { item: ItemDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const onItemUpdated = useItemUpdated();
  const [place, setPlace] = useState<ChosenPlace>({ storageNodeId: item.location?.storage_node_id ?? null, slotText: "" });
  const [reason, setReason] = useState("");

  const move = useMutation({
    mutationFn: async () => {
      const contents = place.storageNodeId
        ? await queryClient.fetchQuery({ queryKey: ["storage-contents", place.storageNodeId], queryFn: () => storageApi.contents(place.storageNodeId!) })
        : null;
      const slot = resolveChosenSlot(place, contents?.node.rows, contents?.node.columns, contents?.next_free_slot);
      if (contents?.node.rows && !slot) throw new Error("That slot isn't in the box. Use a name like B3.");
      return itemsApi.act(item.id, "move", { storage_node: place.storageNodeId, slot_row: slot?.slot_row ?? null, slot_column: slot?.slot_column ?? null, reason });
    },
    onSuccess: (updatedItem) => { onItemUpdated(updatedItem); onOpenChange(false); },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); move.mutate(); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Move “${item.name}”`}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <ContainerPicker value={place} onChange={setPlace} label="Move to" allowNone />
        <Field label="Reason" optional>
          <Input value={reason} onChange={(event) => setReason(event.target.value)} />
        </Field>
        <ErrorMessage error={move.error} />
        <Button variant="primary" type="submit" disabled={move.isPending}>Move</Button>
      </form>
    </Dialog>
  );
}
