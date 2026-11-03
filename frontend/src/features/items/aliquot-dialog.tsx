import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";

import { itemsApi } from "@/api/items";
import { storageApi } from "@/api/storage";
import type { ItemDetail } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ContainerPicker, resolveChosenSlot, type ChosenPlace } from "@/features/storage/container-picker";

/** "Split this into N tubes": creates the copies and links them to the original. */
export function AliquotDialog({ item, open, onOpenChange }: { item: ItemDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [howMany, setHowMany] = useState(5);
  const [quantityEach, setQuantityEach] = useState("");
  const [place, setPlace] = useState<ChosenPlace>({ storageNodeId: item.location?.storage_node_id ?? null, slotText: "" });

  const split = useMutation({
    mutationFn: async () => {
      if (!place.storageNodeId) throw new Error("Choose where the aliquots go.");
      const contents = await queryClient.fetchQuery({ queryKey: ["storage-contents", place.storageNodeId], queryFn: () => storageApi.contents(place.storageNodeId!) });
      const startSlot = resolveChosenSlot(place, contents.node.rows, contents.node.columns, contents.next_free_slot) ?? { slot_row: 1, slot_column: 1 };
      return itemsApi.aliquot(item.id, {
        how_many: howMany, storage_node: place.storageNodeId, start_row: startSlot.slot_row, start_column: startSlot.slot_column,
        quantity_each: quantityEach || null,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      onOpenChange(false);
      navigate(`/storage/${place.storageNodeId}`);
    },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); split.mutate(); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Split “${item.name}” into aliquots`} description="Each tube is named after the original and linked to it.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Number of tubes"><Input type="number" min={1} max={200} value={howMany} onChange={(event) => setHowMany(Number(event.target.value))} /></Field>
          <Field label={`Amount each${item.quantity_unit ? ` (${item.quantity_unit})` : ""}`} optional><Input inputMode="decimal" value={quantityEach} onChange={(event) => setQuantityEach(event.target.value)} /></Field>
        </div>
        <ContainerPicker value={place} onChange={setPlace} label="Put them in" />
        <ErrorMessage error={split.error} />
        <Button variant="primary" type="submit" disabled={split.isPending}>Make {howMany} aliquots</Button>
      </form>
    </Dialog>
  );
}
