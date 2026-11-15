import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { itemsApi } from "@/api/items";
import type { SlotPosition, StorageNode } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { TextArea } from "@/components/ui/input";
import { slotName } from "@/lib/slots";

type PasteColumnDialogProps = {
  box: StorageNode;
  startSlot: SlotPosition;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
};

/** Paste a column from Excel: one name per line fills the free slots in order. */
export function PasteColumnDialog({ box, startSlot, open, onOpenChange, onSaved }: PasteColumnDialogProps) {
  const [pastedText, setPastedText] = useState("");
  const names = pastedText.split(/\r?\n/).map((line) => line.split("\t")[0]?.trim() ?? "").filter(Boolean);
  const fill = useMutation({
    mutationFn: () => itemsApi.fillBox({ storage_node: box.id, names, start_row: startSlot.slot_row, start_column: startSlot.slot_column }),
    onSuccess: () => { setPastedText(""); onSaved(); onOpenChange(false); },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); fill.mutate(); };
  const startLabel = slotName(startSlot.slot_row, startSlot.slot_column, box.columns ?? 1, box.slot_naming);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Paste a column" description={`Each line becomes one tube, starting at ${startLabel} and skipping slots already in use.`}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Names" hint={`${names.length} ${names.length === 1 ? "tube" : "tubes"} ready to add.`}>
          <TextArea autoFocus rows={10} value={pastedText} onChange={(event) => setPastedText(event.target.value)} placeholder={"pUC19 miniprep\npET28a-GFP\n…"} />
        </Field>
        <ErrorMessage error={fill.error} />
        <Button variant="primary" type="submit" disabled={fill.isPending || names.length === 0}>Add {names.length} tubes</Button>
      </form>
    </Dialog>
  );
}
