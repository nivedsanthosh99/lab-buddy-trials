import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import type { ApiError } from "@/api/http";
import { itemsApi, type ItemForm } from "@/api/items";
import type { ItemDetail } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select, TextArea } from "@/components/ui/input";

import { CustomFieldInputs } from "./custom-field-inputs";
import { useItemUpdated } from "./use-item";
import { useItemTypes } from "./use-item-types";

function formFromItem(item: ItemDetail): ItemForm {
  return {
    name: item.name,
    item_type: item.item_type,
    concentration: item.concentration,
    quantity: item.quantity,
    quantity_unit: item.quantity_unit,
    low_stock_threshold: item.low_stock_threshold,
    expiry_date: item.expiry_date,
    lot_number: item.lot_details?.lot_number ?? "",
    lot_vendor: item.lot_details?.vendor ?? "",
    external_barcode: item.external_barcode,
    notes: item.notes,
    field_values: item.field_values,
    aliases: item.aliases,
  };
}

export function EditItemDialog({ item, open, onOpenChange }: { item: ItemDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const itemTypes = useItemTypes();
  const onItemUpdated = useItemUpdated();
  const [form, setForm] = useState<ItemForm>(() => formFromItem(item));
  const [aliasText, setAliasText] = useState(item.aliases.join(", "));
  const save = useMutation({
    mutationFn: () =>
      itemsApi.update(item.id, {
        ...form,
        quantity: form.quantity || null,
        low_stock_threshold: form.low_stock_threshold || null,
        expiry_date: form.expiry_date || null,
        aliases: aliasText.split(",").map((alias) => alias.trim()).filter(Boolean),
      }),
    onSuccess: (updatedItem) => { onItemUpdated(updatedItem); onOpenChange(false); },
  });
  const fieldErrors = (save.error as ApiError | null)?.fields ?? {};
  const chosenType = itemTypes.data?.find((itemType) => itemType.id === form.item_type);
  const text = (fieldName: keyof ItemForm) => ({
    value: (form[fieldName] as string | null | undefined) ?? "",
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [fieldName]: event.target.value }),
  });
  const submit = (event: FormEvent) => { event.preventDefault(); save.mutate(); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Edit item" description="Only the name is required.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Name" error={fieldErrors.name}><Input required {...text("name")} /></Field>
        <Field label="Type" optional>
          <Select value={form.item_type ?? ""} onChange={(event) => setForm({ ...form, item_type: event.target.value ? Number(event.target.value) : null })}>
            <option value="">No type</option>
            {itemTypes.data?.map((itemType) => <option key={itemType.id} value={itemType.id}>{itemType.name}</option>)}
          </Select>
        </Field>
        <Field label="Concentration" optional><Input {...text("concentration")} /></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Quantity" optional error={fieldErrors.quantity}><Input inputMode="decimal" {...text("quantity")} /></Field>
          <Field label="Unit" optional><Input placeholder="mL" {...text("quantity_unit")} /></Field>
          <Field label="Low stock at" optional><Input inputMode="decimal" {...text("low_stock_threshold")} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Lot number" optional><Input {...text("lot_number")} /></Field>
          <Field label="Vendor" optional><Input {...text("lot_vendor")} /></Field>
        </div>
        <Field label="Expiry date" optional><Input type="date" {...text("expiry_date")} /></Field>
        <Field label="Barcode on the tube" optional hint="If it came with one printed on it."><Input {...text("external_barcode")} /></Field>
        <Field label="Other names" optional hint="Comma separated. Search finds these too."><Input value={aliasText} onChange={(event) => setAliasText(event.target.value)} /></Field>
        {chosenType && chosenType.field_definitions.length > 0 && (
          <CustomFieldInputs definitions={chosenType.field_definitions} values={form.field_values ?? {}} onChange={(fieldValues) => setForm({ ...form, field_values: fieldValues })} errors={fieldErrors} />
        )}
        <Field label="Notes" optional><TextArea {...text("notes")} /></Field>
        <ErrorMessage error={save.error} />
        <Button variant="primary" type="submit" disabled={save.isPending}>Save</Button>
      </form>
    </Dialog>
  );
}
