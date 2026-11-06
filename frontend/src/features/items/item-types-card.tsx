import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { itemsApi } from "@/api/items";
import type { FieldDefinition, ItemType } from "@/api/types";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { useItemTypes } from "@/features/items/use-item-types";

import { RemoveFieldDialog } from "./remove-field-dialog";

const FIELD_KINDS = [
  { value: "text", label: "Text" }, { value: "long_text", label: "Long text" }, { value: "number", label: "Number" },
  { value: "date", label: "Date" }, { value: "choice", label: "Choice from a list" }, { value: "link", label: "Web link" },
];

/** Item types and their optional extra fields. Nothing here is ever required. */
export function ItemTypesCard() {
  const queryClient = useQueryClient();
  const itemTypes = useItemTypes();
  const [newTypeName, setNewTypeName] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["item-types"] });
  const createType = useMutation({ mutationFn: () => itemsApi.createItemType(newTypeName), onSuccess: () => { setNewTypeName(""); void refresh(); } });
  const submit = (event: FormEvent) => { event.preventDefault(); createType.mutate(); };

  return (
    <Card>
      <CardTitle>Types and their extra fields</CardTitle>
      <ul className="mb-4 flex flex-col gap-3">
        {itemTypes.data?.map((itemType) => <ItemTypeRow key={itemType.id} itemType={itemType} onChanged={refresh} />)}
      </ul>
      <form onSubmit={submit} className="flex gap-2">
        <Input aria-label="New item type" placeholder="New type, e.g. Bacterial strain" value={newTypeName} onChange={(event) => setNewTypeName(event.target.value)} />
        <Button type="submit" disabled={!newTypeName.trim()}>Add</Button>
      </form>
      <ErrorMessage error={createType.error} />
    </Card>
  );
}

function ItemTypeRow({ itemType, onChanged }: { itemType: ItemType; onChanged: () => void }) {
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState("text");
  const [choicesText, setChoicesText] = useState("");
  const addField = useMutation({
    mutationFn: () => {
      const key = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 50) || "field";
      const choices = kind === "choice" ? choicesText.split(",").map((choice) => choice.trim()).filter(Boolean) : [];
      return itemsApi.addField(itemType.id, { key, label, kind, choices });
    },
    onSuccess: () => { setLabel(""); setChoicesText(""); onChanged(); },
  });
  const [removing, setRemoving] = useState<FieldDefinition | null>(null);
  const itemCount = itemType.item_count ?? 0;

  return (
    <li className="rounded-md border border-border p-3">
      <details>
        <summary className="cursor-pointer font-semibold">
          {itemType.name}{" "}
          <span className="font-normal text-muted-foreground">
            · {itemType.field_definitions.length} extra {itemType.field_definitions.length === 1 ? "field" : "fields"} · used by {itemCount} {itemCount === 1 ? "item" : "items"}
          </span>
        </summary>
        {itemCount > 0 && (
          <div className="mt-2">
            <Alert tone="warning">Changes to {itemType.name} reach all {itemCount} of its items, for everyone in the lab.</Alert>
          </div>
        )}
        <ul className="my-2 flex flex-col gap-1">
          {itemType.field_definitions.map((field) => (
            <li key={field.id} className="flex items-center justify-between gap-2 text-small">
              <span>
                {field.label} <span className="text-muted-foreground">· {FIELD_KINDS.find((fieldKind) => fieldKind.value === field.kind)?.label}</span>
                {(field.items_with_value ?? 0) > 0 && <span className="lf-mono text-caption text-muted-foreground"> · {field.items_with_value} with a value</span>}
              </span>
              <Button size="small" variant="ghost" onClick={() => setRemoving(field)}>Remove…</Button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Input aria-label="Field name" className="w-40 flex-1" placeholder="Field name" value={label} onChange={(event) => setLabel(event.target.value)} />
          <Select aria-label="Field kind" className="w-40" value={kind} onChange={(event) => setKind(event.target.value)}>
            {FIELD_KINDS.map((fieldKind) => <option key={fieldKind.value} value={fieldKind.value}>{fieldKind.label}</option>)}
          </Select>
          {kind === "choice" && <Input aria-label="Choices" className="w-full" placeholder="Choices, comma separated" value={choicesText} onChange={(event) => setChoicesText(event.target.value)} />}
          <Button size="small" disabled={!label.trim()} onClick={() => addField.mutate()}>Add field</Button>
        </div>
        {label.trim() && itemCount > 0 && (
          <p className="mt-1 text-caption text-muted-foreground">“{label.trim()}” will appear on all {itemCount} {itemType.name} items, for everyone. It stays optional. Pick the kind carefully: it can't change once items have values in it.</p>
        )}
        <ErrorMessage error={addField.error} />
        {removing && <RemoveFieldDialog itemType={itemType} field={removing} onClose={() => setRemoving(null)} onRemoved={onChanged} />}
      </details>
    </li>
  );
}
