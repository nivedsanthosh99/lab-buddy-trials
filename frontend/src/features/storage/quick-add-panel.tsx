import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { itemsApi } from "@/api/items";
import type { SlotPosition, StorageNode } from "@/api/types";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { QueueNewItemsCheckbox } from "@/features/labels/queue/add-to-queue";
import { useQueueNewItems } from "@/features/labels/queue/use-label-queue";
import { useItemTypes } from "@/features/items/use-item-types";
import { slotName } from "@/lib/slots";

type QuickAddPanelProps = {
  box: StorageNode;
  slot: SlotPosition;
  onSaved: (savedSlot: SlotPosition) => void;
};

/**
 * Adds one tube to the chosen slot with the fewest possible fields. After
 * "Save & next slot" the cursor stays in the name box for the next tube.
 * The card is dashed because nothing is saved until you press Save.
 */
export function QuickAddPanel({ box, slot, onSaved }: QuickAddPanelProps) {
  const itemTypes = useItemTypes();
  const nameInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [concentration, setConcentration] = useState("");
  const [itemTypeId, setItemTypeId] = useState<string>(box.usual_item_type ? String(box.usual_item_type) : "");
  const [lastSavedName, setLastSavedName] = useState<string | null>(null);
  const labelQueue = useQueueNewItems({ quiet: true });

  useEffect(() => nameInput.current?.focus(), [slot]);

  const save = useMutation({
    mutationFn: () =>
      itemsApi.create({
        name, concentration, storage_node: box.id, slot_row: slot.slot_row, slot_column: slot.slot_column,
        item_type: itemTypeId ? Number(itemTypeId) : null,
      }),
    onSuccess: (savedItem) => {
      setLastSavedName(savedItem.name);
      labelQueue.queueNewItems([savedItem.id]);
      setName("");
      onSaved(slot);
    },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); save.mutate(); };
  const slotLabel = slotName(slot.slot_row, slot.slot_column, box.columns ?? 1, box.slot_naming);

  return (
    <Card draft>
      <CardTitle>Add to slot {slotLabel}</CardTitle>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Name" hint="What's written on the tube.">
          <Input ref={nameInput} required value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Concentration" optional>
          <Input placeholder="e.g. 50 ng/µL" value={concentration} onChange={(event) => setConcentration(event.target.value)} />
        </Field>
        <Field label="Type" optional>
          <Select value={itemTypeId} onChange={(event) => setItemTypeId(event.target.value)}>
            <option value="">No type</option>
            {itemTypes.data?.map((itemType) => <option key={itemType.id} value={itemType.id}>{itemType.name}</option>)}
          </Select>
        </Field>
        <ErrorMessage error={save.error} />
        <QueueNewItemsCheckbox isOn={labelQueue.isOn} setIsOn={labelQueue.setIsOn} />
        {lastSavedName && !save.error && <Alert tone="success">Saved “{lastSavedName}”{labelQueue.isOn ? ", label queued" : ""}.</Alert>}
        <Button variant="primary" type="submit" size="large" disabled={save.isPending || !name.trim()}>Save & next slot</Button>
      </form>
    </Card>
  );
}
