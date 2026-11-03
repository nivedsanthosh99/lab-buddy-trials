import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { itemsApi } from "@/api/items";
import type { ItemDetail } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { usePeople } from "@/features/admin/use-admin-data";

import { useItemUpdated } from "./use-item";

/** Hand an item to someone else, e.g. when a person leaves the lab. */
export function ChangeOwnerDialog({ item, open, onOpenChange }: { item: ItemDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const people = usePeople();
  const onItemUpdated = useItemUpdated();
  const [newOwnerId, setNewOwnerId] = useState("");
  const change = useMutation({
    mutationFn: () => itemsApi.act(item.id, "change-owner", { owner: Number(newOwnerId) }),
    onSuccess: (updatedItem) => { onItemUpdated(updatedItem); onOpenChange(false); },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); change.mutate(); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Give “${item.name}” to someone else`}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="New owner">
          <Select required value={newOwnerId} onChange={(event) => setNewOwnerId(event.target.value)}>
            <option value="">Choose…</option>
            {people.data?.filter((person) => person.id !== item.owner).map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
          </Select>
        </Field>
        <ErrorMessage error={change.error} />
        <Button variant="primary" type="submit" disabled={!newOwnerId || change.isPending}>Change owner</Button>
      </form>
    </Dialog>
  );
}
