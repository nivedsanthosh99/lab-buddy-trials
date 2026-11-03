import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";

import { storageApi } from "@/api/storage";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";

import { BoxSizePicker, type BoxSize } from "./box-size-picker";
import { STORAGE_KINDS } from "./storage-labels";
import { STORAGE_TREE_KEY } from "./use-storage-tree";

type AddStorageDialogProps = { open: boolean; onOpenChange: (open: boolean) => void; parentId: number | null };

/** Add a freezer from a ready-made layout, or add a single location by hand. */
export function AddStorageDialog({ open, onOpenChange, parentId }: AddStorageDialogProps) {
  const [mode, setMode] = useState<"template" | "single">(parentId === null ? "template" : "single");
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={parentId === null ? "Add storage" : "Add inside this location"}>
      {parentId === null && (
        <div role="tablist" className="mb-4 flex gap-2">
          <Button role="tab" aria-selected={mode === "template"} variant={mode === "template" ? "primary" : "secondary"} size="small" onClick={() => setMode("template")}>
            Ready-made layout
          </Button>
          <Button role="tab" aria-selected={mode === "single"} variant={mode === "single" ? "primary" : "secondary"} size="small" onClick={() => setMode("single")}>
            Just one
          </Button>
        </div>
      )}
      {mode === "template" ? <FromTemplateForm onDone={() => onOpenChange(false)} /> : <SingleNodeForm parentId={parentId} onDone={() => onOpenChange(false)} />}
    </Dialog>
  );
}

function FromTemplateForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const templates = useQuery({ queryKey: ["storage-templates"], queryFn: storageApi.starterTemplates });
  const [templateKey, setTemplateKey] = useState("upright_minus_80");
  const [name, setName] = useState("");
  const create = useMutation({
    mutationFn: () => storageApi.createFromTemplate(templateKey, name, null),
    onSuccess: async (unit) => {
      await queryClient.invalidateQueries({ queryKey: STORAGE_TREE_KEY });
      onDone();
      navigate(`/storage/${unit.id}`);
    },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); create.mutate(); };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Layout">
        <Select value={templateKey} onChange={(event) => setTemplateKey(event.target.value)}>
          {templates.data?.templates.map((template) => <option key={template.key} value={template.key}>{template.title}</option>)}
        </Select>
      </Field>
      <Field label="Name" hint="What people call it, e.g. “Freezer 3” or “Big −80 in room 204”.">
        <Input required value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <ErrorMessage error={create.error} />
      <Button variant="primary" type="submit" disabled={create.isPending}>Create</Button>
      <p className="text-small text-muted-foreground">You can add boxes to the racks afterwards, many at once.</p>
    </form>
  );
}

function SingleNodeForm({ parentId, onDone }: { parentId: number | null; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [kind, setKind] = useState(parentId === null ? "freezer" : "box");
  const [temperatureLabel, setTemperatureLabel] = useState("");
  const [boxSize, setBoxSize] = useState<BoxSize>({ rows: 9, columns: 9 });
  const create = useMutation({
    mutationFn: () =>
      storageApi.create({
        parent: parentId, name, kind, temperature_label: temperatureLabel,
        rows: kind === "box" ? boxSize.rows : null, columns: kind === "box" ? boxSize.columns : null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: STORAGE_TREE_KEY });
      await queryClient.invalidateQueries({ queryKey: ["storage-contents", parentId] });
      onDone();
    },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); create.mutate(); };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Kind">
        <Select value={kind} onChange={(event) => setKind(event.target.value)}>
          {STORAGE_KINDS.map((storageKind) => <option key={storageKind.value} value={storageKind.value}>{storageKind.label}</option>)}
        </Select>
      </Field>
      <Field label="Name">
        <Input required value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      {kind === "box" ? (
        <BoxSizePicker value={boxSize} onChange={setBoxSize} />
      ) : (
        <Field label="Temperature" optional hint="For example −80 °C.">
          <Input value={temperatureLabel} onChange={(event) => setTemperatureLabel(event.target.value)} />
        </Field>
      )}
      <ErrorMessage error={create.error} />
      <Button variant="primary" type="submit" disabled={create.isPending}>Add</Button>
    </form>
  );
}
