import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import type { ApiError } from "@/api/http";
import { labelsApi } from "@/api/labels";
import type { LabelTemplate } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Loading, PageHeader } from "@/components/ui/page";

const LABEL_FIELDS = [
  { key: "name", label: "Name" }, { key: "short_id", label: "Short ID" }, { key: "date", label: "Date added" },
  { key: "owner", label: "Owner" }, { key: "concentration", label: "Concentration" }, { key: "type", label: "Type" },
  { key: "location", label: "Location" }, { key: "lot", label: "Lot" },
];

const NUMBER_SETTINGS: { key: keyof LabelTemplate; label: string }[] = [
  { key: "label_width_mm", label: "Label width (mm)" }, { key: "label_height_mm", label: "Label height (mm)" },
  { key: "page_width_mm", label: "Page width (mm)" }, { key: "page_height_mm", label: "Page height (mm)" },
  { key: "columns", label: "Labels across" }, { key: "rows", label: "Labels down" },
  { key: "margin_top_mm", label: "Top margin (mm)" }, { key: "margin_left_mm", label: "Left margin (mm)" },
  { key: "gap_horizontal_mm", label: "Gap across (mm)" }, { key: "gap_vertical_mm", label: "Gap down (mm)" },
  { key: "font_size_pt", label: "Text size (pt)" },
];

/** A simple form-based label designer: size, sheet layout and which fields to print. */
export function LabelTemplatesPage() {
  const templates = useQuery({ queryKey: ["label-templates"], queryFn: labelsApi.templates });
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  if (templates.isPending) return <Loading />;
  const editing = editingId === "new" ? templates.data?.[0] : templates.data?.find((template) => template.id === editingId);

  return (
    <>
      <PageHeader title="Label templates" actions={<Button onClick={() => setEditingId("new")}>New template</Button>} />
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <ul className="flex flex-col gap-1">
          {templates.data?.map((template) => (
            <li key={template.id}>
              <button type="button" onClick={() => setEditingId(template.id)} className="w-full rounded-md px-3 py-2 text-left text-small hover:bg-card aria-pressed:bg-muted" aria-pressed={editingId === template.id}>
                {template.name}
              </button>
            </li>
          ))}
        </ul>
        {editing && <TemplateForm key={String(editingId)} startFrom={editing} isNew={editingId === "new"} onDone={() => setEditingId(null)} />}
      </div>
    </>
  );
}

function TemplateForm({ startFrom, isNew, onDone }: { startFrom: LabelTemplate; isNew: boolean; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [template, setTemplate] = useState<LabelTemplate>({ ...startFrom, name: isNew ? `${startFrom.name} (copy)` : startFrom.name });
  const save = useMutation({
    mutationFn: () => {
      const { id, built_in_key, labels_per_page, ...settings } = template;
      void built_in_key; void labels_per_page;
      return isNew ? labelsApi.createTemplate(settings) : labelsApi.updateTemplate(id, settings);
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["label-templates"] }); onDone(); },
  });
  const remove = useMutation({
    mutationFn: () => labelsApi.deleteTemplate(template.id),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["label-templates"] }); onDone(); },
  });
  const toggleField = (fieldKey: string) =>
    setTemplate({ ...template, fields: template.fields.includes(fieldKey) ? template.fields.filter((key) => key !== fieldKey) : [...template.fields, fieldKey] });
  const fieldErrors = (save.error as ApiError | null)?.fields ?? {};
  const submit = (event: FormEvent) => { event.preventDefault(); save.mutate(); };

  return (
    <Card draft={isNew}>
      <CardTitle>{isNew ? "New template" : template.name}</CardTitle>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Name"><Input required value={template.name} onChange={(event) => setTemplate({ ...template, name: event.target.value })} /></Field>
        <Field label="Printer">
          <Select value={template.layout} onChange={(event) => setTemplate({ ...template, layout: event.target.value as LabelTemplate["layout"] })}>
            <option value="sheet">Sheet of labels (office printer)</option>
            <option value="roll">Label roll, one label per page</option>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {NUMBER_SETTINGS.map((setting) => (
            <Field key={setting.key} label={setting.label} error={fieldErrors[setting.key]}>
              <Input inputMode="decimal" value={String(template[setting.key] ?? "")} onChange={(event) => setTemplate({ ...template, [setting.key]: event.target.value })} />
            </Field>
          ))}
        </div>
        <fieldset className="flex flex-wrap gap-3">
          <legend className="mb-1 text-small font-semibold">Print these, in this order</legend>
          {LABEL_FIELDS.map((field) => (
            <label key={field.key} className="flex items-center gap-1 text-small">
              <input type="checkbox" className="h-4 w-4" checked={template.fields.includes(field.key)} onChange={() => toggleField(field.key)} /> {field.label}
            </label>
          ))}
        </fieldset>
        <label className="flex items-center gap-2 text-small">
          <input type="checkbox" className="h-4 w-4" checked={template.include_qr_code} onChange={(event) => setTemplate({ ...template, include_qr_code: event.target.checked })} /> Include a QR code
        </label>
        <ErrorMessage error={save.error ?? remove.error} />
        <div className="flex gap-2">
          <Button variant="primary" type="submit" disabled={save.isPending}>Save template</Button>
          {!isNew && !template.built_in_key && <Button variant="danger" onClick={() => remove.mutate()}>Delete</Button>}
        </div>
      </form>
    </Card>
  );
}
