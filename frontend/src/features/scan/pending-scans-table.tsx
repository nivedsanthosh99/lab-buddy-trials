import { useMemo, useState } from "react";

import type { PendingScan } from "@/api/types";
import { useToast } from "@/components/feedback/toasts";
import { emptyRows, type Cells } from "@/components/sheet/sheet-operations";
import { computeSheet, Spreadsheet, type SheetColumn } from "@/components/sheet/spreadsheet";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formulaProblems, rowValues, useItemSheetColumns } from "@/features/items/sheet/item-sheet-columns";
import { useSheetSaving, type OutgoingRow } from "@/features/items/sheet/use-sheet-saving";
import { QueueNewItemsCheckbox } from "@/features/labels/queue/add-to-queue";
import { useQueueNewItems } from "@/features/labels/queue/use-label-queue";

/**
 * Pending scans as a sheet: one row per scanned tube. Rows with a name are
 * saved as items in the place they were scanned (unless a Box is typed), and
 * their scans are marked done. Rows left without a name stay pending.
 */
export function PendingScansTable({ scans }: { scans: PendingScan[] }) {
  const showToast = useToast();
  const itemColumns = useItemSheetColumns();
  const columns: SheetColumn[] = useMemo(() => [{ key: "scanned_at", label: "Scanned at", width: 170, readOnly: true }, ...itemColumns], [itemColumns]);
  const [cells, setCells] = useState<Cells>(() => startingCells(scans, columns));
  const computed = useMemo(() => computeSheet(cells), [cells]);

  const labelQueue = useQueueNewItems({ quiet: true });
  const saving = useSheetSaving({
    onSaved: (result) => {
      labelQueue.queueNewItems(result.item_ids);
      showToast({ title: `Described ${result.item_ids.length} scanned ${result.item_ids.length === 1 ? "tube" : "tubes"}`, tone: "success" });
    },
  });

  const itemColumnsOnly = columns.slice(1);
  const outgoing: OutgoingRow[] = computed.flatMap((computedRow, sheetRowIndex) => {
    const scan = scans[sheetRowIndex];
    const values = rowValues(itemColumnsOnly, computedRow.slice(1));
    return scan && values.name ? [{ sheetRowIndex, row: { values, pending_scan: scan.id } }] : [];
  });

  const rowProblems: Record<number, string[]> = { ...saving.serverProblems };
  computed.forEach((computedRow, sheetRowIndex) => {
    const problems = formulaProblems(columns, computedRow);
    if (problems.length) rowProblems[sheetRowIndex] = problems;
  });
  const problemCount = Object.keys(rowProblems).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-small text-muted-foreground">
          Give each tube a name. Box and Slot can stay empty: the tube stays where it was scanned. Rows without a name stay pending.
        </p>
        <Button variant="primary" disabled={outgoing.length === 0 || saving.save.isPending} onClick={() => saving.save.mutate(outgoing)}>
          Save {outgoing.length || ""} {outgoing.length === 1 ? "item" : "items"}
        </Button>
      </div>
      <QueueNewItemsCheckbox isOn={labelQueue.isOn} setIsOn={labelQueue.setIsOn} />
      <ErrorMessage error={saving.save.error} />
      {problemCount > 0 && (
        <Alert tone="error">
          {problemCount} {problemCount === 1 ? "row needs" : "rows need"} fixing (marked ⚠). Nothing was saved.
          <ul className="mt-1 list-disc pl-5">
            {Object.entries(rowProblems).slice(0, 5).map(([sheetRowIndex, problems]) => (
              <li key={sheetRowIndex}>{scans[Number(sheetRowIndex)]?.scanned_text}: {problems.join(" ")}</li>
            ))}
          </ul>
        </Alert>
      )}
      <Spreadsheet
        label="Pending scans"
        columns={columns}
        cells={cells}
        onCellsChange={setCells}
        rowProblems={rowProblems}
        rowHeaders={scans.map((scan) => scan.scanned_text)}
        canChangeRows={false}
      />
    </div>
  );
}

/** One row per scan: where it was scanned, and its code as the barcode. */
function startingCells(scans: PendingScan[], columns: SheetColumn[]): Cells {
  const cells = emptyRows(scans.length, columns.length);
  const scannedAtColumn = columns.findIndex((column) => column.key === "scanned_at");
  const barcodeColumn = columns.findIndex((column) => column.key === "external_barcode");
  scans.forEach((scan, rowIndex) => {
    const row = cells[rowIndex];
    if (!row) return;
    row[scannedAtColumn] = scan.storage_node_name ?? "No place";
    row[barcodeColumn] = scan.scanned_text;
  });
  return cells;
}
