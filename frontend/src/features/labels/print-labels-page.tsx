import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

import { labelsApi } from "@/api/labels";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { EmptyState, Loading, PageHeader } from "@/components/ui/page";
import { openPdf } from "@/lib/download";

import { PrintPreview } from "./print-preview";
import { QueueList } from "./queue/queue-list";
import { LABEL_QUEUE_KEY, useLabelQueue } from "./queue/use-label-queue";
import { StartPositionPicker } from "./start-position-picker";
import { TemplatePicker } from "./template-picker";

/**
 * The label queue: everything waiting to print, printed together as one PDF.
 * Labels are added from item pages, search, box pages and while adding items.
 */
export function PrintLabelsPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const queue = useLabelQueue();
  const templates = useQuery({ queryKey: ["label-templates"], queryFn: labelsApi.templates });
  const [templateId, setTemplateId] = useState<number | null>(searchParams.get("template") ? Number(searchParams.get("template")) : null);
  const [copies, setCopies] = useState(1);
  const [skipFirst, setSkipFirst] = useState(0);
  // The queue entries in the last PDF, so they can be taken off once printed.
  const [printedEntryIds, setPrintedEntryIds] = useState<number[]>([]);

  const entries = queue.data?.entries ?? [];
  const itemIds = entries.filter((entry) => entry.kind === "item").map((entry) => entry.item_id!);
  const sampleRows = useQuery({
    queryKey: ["label-sample-rows", itemIds[0] ?? "newest"],
    queryFn: () => labelsApi.sampleRows(itemIds[0] ? { item_ids: String(itemIds[0]) } : {}),
  });
  const template = templates.data?.find((candidate) => candidate.id === templateId) ?? templates.data?.[0];

  const print = useMutation({
    mutationFn: () => labelsApi.print({ template: template!.id, from_queue: true, copies, skip_first: skipFirst }),
    onSuccess: (pdf) => {
      setPrintedEntryIds(entries.map((entry) => entry.id));
      openPdf(pdf);
    },
  });
  const removePrinted = useMutation({
    mutationFn: () => labelsApi.removeFromQueue(printedEntryIds),
    onSuccess: (updated) => {
      queryClient.setQueryData(LABEL_QUEUE_KEY, updated);
      setPrintedEntryIds([]);
      setSkipFirst(0);
    },
  });

  if (queue.isPending || templates.isPending) return <Loading />;
  const labelCount = entries.length * copies;

  return (
    <>
      <PageHeader
        title="Label queue"
        meta={`${entries.length} waiting · ${labelCount} ${labelCount === 1 ? "label" : "labels"} to print`}
        subtitle="Add labels from any item, a search or a box, then print them all at once."
        actions={<Link to={template ? `/labels/designer/${template.id}` : "/labels/designer"}><Button>Open the label maker</Button></Link>}
      />
      <ErrorMessage error={queue.error ?? templates.error} />

      {printedEntryIds.length > 0 && (
        <div className="mb-5">
          <Alert tone="success">
            <p className="font-bold">The PDF with {printedEntryIds.length * copies} labels is open. Did they print all right?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="secondary" disabled={removePrinted.isPending} onClick={() => removePrinted.mutate()}>Yes, take them off the queue</Button>
              <Button variant="ghost" onClick={() => setPrintedEntryIds([])}>No, keep them to print again</Button>
            </div>
          </Alert>
        </div>
      )}

      {entries.length === 0 ? (
        <EmptyState
          title="The label queue is empty"
          description="Use “Add to label queue” on an item, select items on Search, or use “Labels” on a box. New items can go straight into the queue as you add them."
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex min-w-0 flex-col gap-5">
            <Card>
              <CardTitle>1 · Choose a template</CardTitle>
              <div data-tour="label-templates"><TemplatePicker templates={templates.data ?? []} chosenId={template?.id ?? null} sampleRow={sampleRows.data?.[0]} onChoose={(chosenId) => { setTemplateId(chosenId); setSkipFirst(0); }} /></div>
            </Card>
            {template && (
              <Card>
                <CardTitle>2 · Check the labels</CardTitle>
                <div data-tour="label-preview"><PrintPreview template={template} itemIds={itemIds} boxId={null} copies={copies} /></div>
                {entries.length > itemIds.length && (
                  <p className="mt-2 text-caption text-muted-foreground">
                    Plus {entries.length - itemIds.length} {entries.length - itemIds.length === 1 ? "label" : "labels"} for boxes or shelves, with their name, ID and QR code.
                  </p>
                )}
              </Card>
            )}
          </div>

          <div className="flex flex-col gap-5">
            <Card className="flex flex-col gap-4">
              <CardTitle>3 · Print</CardTitle>
              <Field label="Copies of each"><Input type="number" min={1} max={20} value={copies} onChange={(event) => setCopies(Math.max(1, Number(event.target.value)))} /></Field>
              {template && <StartPositionPicker template={template} skipFirst={skipFirst} onChange={setSkipFirst} />}
              <ErrorMessage error={print.error} />
              <Button variant="primary" size="large" data-tour="label-print" disabled={!template || print.isPending} onClick={() => print.mutate()}>
                {print.isPending ? "Making PDF…" : `Print ${labelCount} ${labelCount === 1 ? "label" : "labels"}`}
              </Button>
              <p className="text-caption text-muted-foreground">Makes one PDF for any printer. Labels stay in the queue until you say they printed.</p>
            </Card>
            <QueueList entries={entries} />
          </div>
        </div>
      )}
    </>
  );
}
