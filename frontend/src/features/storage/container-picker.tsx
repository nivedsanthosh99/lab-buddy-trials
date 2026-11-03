import { useQuery } from "@tanstack/react-query";

import { storageApi } from "@/api/storage";
import type { SlotPosition } from "@/api/types";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { parseSlotName, slotName } from "@/lib/slots";

import { containersFrom, pathName, useStorageTree } from "./use-storage-tree";

export type ChosenPlace = { storageNodeId: number | null; slotText: string };

type ContainerPickerProps = { value: ChosenPlace; onChange: (place: ChosenPlace) => void; label?: string; allowNone?: boolean };

/** Choose a box (or pouch) and a slot. The first free slot is suggested. */
export function ContainerPicker({ value, onChange, label = "Box", allowNone = false }: ContainerPickerProps) {
  const tree = useStorageTree();
  const containers = containersFrom(tree.nodes);
  const contents = useQuery({
    queryKey: ["storage-contents", value.storageNodeId],
    queryFn: () => storageApi.contents(value.storageNodeId!),
    enabled: value.storageNodeId !== null,
  });
  const box = contents.data?.node;
  const freeSlot = contents.data?.next_free_slot;
  const suggestedSlot = box && freeSlot ? slotName(freeSlot.slot_row, freeSlot.slot_column, box.columns ?? 1, box.slot_naming) : "";

  return (
    <div className="flex flex-col gap-3">
      <Field label={label}>
        <Select value={value.storageNodeId ?? ""} onChange={(event) => onChange({ storageNodeId: event.target.value ? Number(event.target.value) : null, slotText: "" })}>
          <option value="">{allowNone ? "No location" : "Choose…"}</option>
          {containers.map((container) => <option key={container.id} value={container.id}>{pathName(tree.nodes, container)}</option>)}
        </Select>
      </Field>
      {box?.rows ? (
        <Field label="Slot" hint={suggestedSlot ? `Leave empty for the first free slot (${suggestedSlot}).` : "This box is full."}>
          <Input placeholder={suggestedSlot} value={value.slotText} onChange={(event) => onChange({ ...value, slotText: event.target.value })} />
        </Field>
      ) : null}
    </div>
  );
}

/** Turns the picker's choice into what the API expects. */
export function resolveChosenSlot(place: ChosenPlace, rows?: number | null, columns?: number | null, freeSlot?: SlotPosition | null): SlotPosition | null {
  if (!rows || !columns) return null;
  if (!place.slotText.trim()) return freeSlot ?? null;
  return parseSlotName(place.slotText, rows, columns);
}
