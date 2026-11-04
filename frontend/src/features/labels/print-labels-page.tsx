import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

import { labelsApi } from "@/api/labels";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { Loading, PageHeader } from "@/components/ui/page";
import { openPdf } from "@/lib/download";

import { PrintPreview } from "./print-preview";
import { StartPositionPicker } from "./start-position-picker";

/** Print labels for chosen items (?items=1,2,3) or a whole box (?box=7). Always a PDF. */
export function PrintLabelsPage() {
  const [searchParams] = useSearchParams();
  const itemIds = (searchParams.get("items") ?? "").split(",").filter(Boolean).map(Number);
  const boxId = searchParams.get("box") ? Number(searchParams.get("box")) : null;
  const templates = useQuery({ queryKey: ["label-templates"], queryFn: labelsApi.templates });
  const [templateId, setTemplateId] = useState<number | null>(searchParams.get("template") ? Number(searchParams.get("template")) : null);
  const [copies, setCopies] = useState(1);
  const [skipFirst, setSkipFirst] = useState(0);
  const [whatToPrint, setWhatToPrint] = useState<"contents" | "box">("contents");

  const template = templates.data?.find((candidate) => candidate.id === templateId) ?? templates.data?.[0];
  const print = useMutation({
    mutationFn: () =>
      labelsApi.print({
        template: template!.id, copies, skip_first: skipFirst,
        ...(boxId && whatToPrint === "box" ? { storage_node_ids: [boxId] } : boxId ? { whole_box: boxId } : { item_ids: itemIds }),
      }),
    onSuccess: openPdf,
  });

  if (templates.isPending) return <Loading />;
  const nothingChosen = !boxId && itemIds.length === 0;

  return (
    <>
      <PageHeader
        title="Print labels"
        subtitle="Prints to PDF, which works with any printer and label sheet."
        actions={<Link to={template ? `/labels/designer/${template.id}` : "/labels/designer"}><Button>Open the label maker</Button></Link>}
      />
      {nothingChosen ? (
        <Card draft><p>Choose what to print from an item page (“Print label”) or a box page (“Labels”). You can also select several items on the <Link className="underline" to="/search">Search</Link> page.</p></Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-4">
          <p className="font-semibold">{boxId ? "This box" : `${itemIds.length} ${itemIds.length === 1 ? "item" : "items"}`}</p>
          {boxId && (
            <Field label="What to print">
              <Select value={whatToPrint} onChange={(event) => setWhatToPrint(event.target.value as typeof whatToPrint)}>
                <option value="contents">A label for every tube in the box</option>
                <option value="box">One label for the box itself</option>
              </Select>
            </Field>
          )}
          <Field label="Label template">
            <Select value={template?.id ?? ""} onChange={(event) => { setTemplateId(Number(event.target.value)); setSkipFirst(0); }}>
              {templates.data?.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}
            </Select>
          </Field>
          <Field label="Copies of each"><Input type="number" min={1} max={20} value={copies} onChange={(event) => setCopies(Number(event.target.value))} /></Field>
          {template && <StartPositionPicker template={template} skipFirst={skipFirst} onChange={setSkipFirst} />}
          <ErrorMessage error={print.error} />
          <Button variant="primary" size="large" disabled={!template || print.isPending} onClick={() => print.mutate()}>{print.isPending ? "Making PDF…" : "Make PDF"}</Button>
        </Card>
        {template && (
          <Card>
            <h2 className="lf-card__title">Preview</h2>
            {boxId && whatToPrint === "box" ? (
              <p className="text-small text-muted-foreground">One label for the box itself, using its name, ID and QR code.</p>
            ) : (
              <PrintPreview template={template} itemIds={itemIds} boxId={boxId} copies={copies} />
            )}
          </Card>
        )}
        </div>
      )}
    </>
  );
}
