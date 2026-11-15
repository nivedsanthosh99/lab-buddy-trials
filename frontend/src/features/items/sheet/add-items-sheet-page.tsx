import { useMemo, useState } from "react";
import { Link } from "react-router";

import { emptyRows, type Cells } from "@/components/sheet/sheet-operations";
import { computeSheet, Spreadsheet } from "@/components/sheet/spreadsheet";
import { useToast } from "@/components/feedback/toasts";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page";

import { QueueNewItemsCheckbox } from "@/features/labels/queue/add-to-queue";
import { useQueueNewItems } from "@/features/labels/queue/use-label-queue";

import { formulaProblems, rowValues, useItemSheetColumns } from "./item-sheet-columns";
import { useSheetSaving, type OutgoingRow } from "./use-sheet-saving";

const STARTING_ROWS = 20;

/** Type or paste many items at once, like a spreadsheet. */
export function AddItemsSheetPage() {
  const columns = useItemSheetColumns();
  const showToast = useToast();
  const [cells, setCells] = useState<Cells>(() => emptyRows(STARTING_ROWS, columns.length));
  const computed = useMemo(() => computeSheet(cells), [cells]);

  const labelQueue = useQueueNewItems({ quiet: true });
  const saving = useSheetSaving({
    onSaved: (result) => {
      labelQueue.queueNewItems(result.item_ids);
      showToast({
        title: `Added ${result.item_ids.length} ${result.item_ids.length === 1 ? "item" : "items"}`,
        message: labelQueue.isOn ? "Their labels are in the label queue." : undefined,
        tone: "success",
      });
      setCells(emptyRows(STARTING_ROWS, columns.length));
    },
  });

  // Only rows with something typed in are sent.
  const outgoing: OutgoingRow[] = computed.flatMap((computedRow, sheetRowIndex) => {
    const values = rowValues(columns, computedRow);
    return Object.keys(values).length ? [{ sheetRowIndex, row: { values } }] : [];
  });

  const rowProblems: Record<number, string[]> = { ...saving.serverProblems };
  computed.forEach((computedRow, sheetRowIndex) => {
    const problems = formulaProblems(columns, computedRow);
    if (problems.length) rowProblems[sheetRowIndex] = [...problems, ...(rowProblems[sheetRowIndex] ?? [])];
  });
  const problemCount = Object.keys(rowProblems).length;
  const isBusy = saving.check.isPending || saving.save.isPending;

  return (
    <>
      <PageHeader
        title="Add many items"
        meta={`${outgoing.length} ${outgoing.length === 1 ? "row" : "rows"} filled in`}
        subtitle={<>Type or paste from Excel. Leave Box empty for items with no place yet, and Slot empty for the next free slot. For a file, use <Link to="/import" className="text-primary underline">Import</Link>.</>}
        actions={
          <>
            <Button disabled={isBusy || outgoing.length === 0} onClick={() => saving.check.mutate(outgoing)}>Check</Button>
            <Button variant="primary" data-tour="sheet-save" disabled={isBusy || outgoing.length === 0} onClick={() => saving.save.mutate(outgoing)}>
              Save {outgoing.length || ""} {outgoing.length === 1 ? "item" : "items"}
            </Button>
          </>
        }
      />
      <div className="flex flex-col gap-3">
        <QueueNewItemsCheckbox isOn={labelQueue.isOn} setIsOn={labelQueue.setIsOn} />
        <ErrorMessage error={saving.check.error ?? saving.save.error} />
        {problemCount > 0 && (
          <Alert tone="error">
            {problemCount} {problemCount === 1 ? "row needs" : "rows need"} fixing (marked ⚠; point at the row number to see why). Nothing was saved.
            <ul className="mt-1 list-disc pl-5">
              {Object.entries(rowProblems).slice(0, 5).map(([sheetRowIndex, problems]) => (
                <li key={sheetRowIndex}>Row {Number(sheetRowIndex) + 1}: {problems.join(" ")}</li>
              ))}
            </ul>
          </Alert>
        )}
        {saving.lastResult && problemCount === 0 && !saving.lastResult.saved && (
          <Alert tone="success">Every row is fine. Press “Save” to add them.</Alert>
        )}
        <Spreadsheet
          label="New items"
          columns={columns}
          cells={cells}
          onCellsChange={setCells}
          rowProblems={rowProblems}
        />
      </div>
    </>
  );
}
