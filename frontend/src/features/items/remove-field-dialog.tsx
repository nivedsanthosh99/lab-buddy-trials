import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { itemsApi } from "@/api/items";
import type { FieldDefinition, ItemType } from "@/api/types";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type RemoveFieldDialogProps = { itemType: ItemType; field: FieldDefinition; onClose: () => void; onRemoved: () => void };

/** Says what removing a field does to the lab's items, and asks for its name when items have values in it. */
export function RemoveFieldDialog({ itemType, field, onClose, onRemoved }: RemoveFieldDialogProps) {
  const [typedName, setTypedName] = useState("");
  const itemCount = itemType.item_count ?? 0;
  const valueCount = field.items_with_value ?? 0;
  const needsTypedName = valueCount > 0;
  const remove = useMutation({
    mutationFn: () => itemsApi.removeField(itemType.id, field.id, typedName.trim()),
    onSuccess: () => { onRemoved(); onClose(); },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={`Remove “${field.label}” from ${itemType.name}?`}>
      <div className="flex flex-col gap-4 text-small">
        <Alert tone="warning">
          <p className="font-bold">This changes {itemCount === 1 ? "1 item" : `all ${itemCount} items`} of this type, for everyone in the lab.</p>
          <ul className="mt-1 list-disc pl-5">
            <li>“{field.label}” disappears from their pages and from the forms for adding and editing {itemType.name} items.</li>
            {valueCount > 0 ? (
              <li><strong>{valueCount} {valueCount === 1 ? "item has" : "items have"} a value in it.</strong> The values are kept but hidden. Adding a field with exactly the same name brings them back.</li>
            ) : (
              <li>No item has a value in it yet.</li>
            )}
            <li>The change is recorded in the audit log.</li>
          </ul>
        </Alert>
        {needsTypedName && (
          <Field label={`Type “${field.label}” to confirm`}>
            <Input autoFocus value={typedName} onChange={(event) => setTypedName(event.target.value)} autoComplete="off" />
          </Field>
        )}
        <ErrorMessage error={remove.error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Keep the field</Button>
          <Button variant="danger" disabled={remove.isPending || (needsTypedName && typedName.trim() !== field.label)} onClick={() => remove.mutate()}>
            Remove “{field.label}”
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
