import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { storageApi } from "@/api/storage";
import type { StorageNode } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { BoxSizePicker, type BoxSize } from "./box-size-picker";
import { STORAGE_TREE_KEY } from "./use-storage-tree";

export function AddBoxesDialog({ parent, open, onOpenChange }: { parent: StorageNode; open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const [count, setCount] = useState(4);
  const [namePattern, setNamePattern] = useState("Box {number}");
  const [firstNumber, setFirstNumber] = useState(1);
  const [boxSize, setBoxSize] = useState<BoxSize>({ rows: 9, columns: 9 });
  const add = useMutation({
    mutationFn: () => storageApi.addBoxes(parent.id, { count, name_pattern: namePattern, first_number: firstNumber, box_size: "custom", rows: boxSize.rows, columns: boxSize.columns }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: STORAGE_TREE_KEY });
      await queryClient.invalidateQueries({ queryKey: ["storage-contents", parent.id] });
      onOpenChange(false);
    },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); add.mutate(); };
  const example = namePattern.replace("{number}", String(firstNumber)).replace("{letter}", "A");

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Add boxes to ${parent.name}`}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="How many"><Input type="number" min={1} max={100} value={count} onChange={(event) => setCount(Number(event.target.value))} /></Field>
          <Field label="Start numbering at"><Input type="number" min={0} value={firstNumber} onChange={(event) => setFirstNumber(Number(event.target.value))} /></Field>
        </div>
        <Field label="Names" hint={`{number} becomes 1, 2, 3…; {letter} becomes A, B, C…. First box: “${example}”.`}>
          <Input value={namePattern} onChange={(event) => setNamePattern(event.target.value)} />
        </Field>
        <BoxSizePicker value={boxSize} onChange={setBoxSize} />
        <ErrorMessage error={add.error} />
        <Button variant="primary" type="submit" disabled={add.isPending}>Add {count} boxes</Button>
      </form>
    </Dialog>
  );
}
