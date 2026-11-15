import { useMemo } from "react";

import type { SheetColumn } from "@/components/sheet/spreadsheet";
import type { ComputedCell } from "@/components/sheet/formulas/compute-sheet";
import { containersFrom, pathName, useStorageTree } from "@/features/storage/use-storage-tree";

import { useItemTypes } from "../use-item-types";

/** The sheet's columns. Keys are the server's import targets. */
export function useItemSheetColumns({ withLocation = true }: { withLocation?: boolean } = {}): SheetColumn[] {
  const itemTypes = useItemTypes();
  const tree = useStorageTree();

  return useMemo(() => {
    const boxPaths = containersFrom(tree.nodes).map((box) => pathName(tree.nodes, box));
    const columns: SheetColumn[] = [
      { key: "name", label: "Name", width: 200, placeholder: "Required" },
      { key: "item_type", label: "Type", width: 130, options: (itemTypes.data ?? []).map((itemType) => itemType.name) },
      { key: "location", label: "Box", width: 240, options: boxPaths, placeholder: "Freezer › Rack › Box" },
      { key: "slot", label: "Slot", width: 70, mono: true, placeholder: "next free" },
      { key: "concentration", label: "Concentration", width: 120 },
      { key: "quantity", label: "Quantity", width: 90, mono: true },
      { key: "quantity_unit", label: "Unit", width: 70, options: ["µL", "mL", "L", "mg", "g", "vials", "tubes", "pieces"] },
      { key: "expiry_date", label: "Expiry", width: 110, mono: true, placeholder: "2026-12-31" },
      { key: "lot_number", label: "Lot", width: 100, mono: true },
      { key: "lot_vendor", label: "Vendor", width: 120 },
      { key: "external_barcode", label: "Barcode", width: 130, mono: true },
      { key: "aliases", label: "Other names", width: 150, placeholder: "comma separated" },
      { key: "notes", label: "Notes", width: 200 },
    ];
    return withLocation ? columns : columns.filter((column) => column.key !== "location" && column.key !== "slot");
  }, [itemTypes.data, tree.nodes, withLocation]);
}

/** The worked-out values of one row, by column key, for the server. Formulas are sent as their results. */
export function rowValues(columns: SheetColumn[], computedRow: ComputedCell[] | undefined): Record<string, string> {
  const values: Record<string, string> = {};
  columns.forEach((column, columnIndex) => {
    const text = computedRow?.[columnIndex]?.text.trim() ?? "";
    if (text) values[column.key] = text;
  });
  return values;
}

/** Formula errors in a row, said the way the server says problems. */
export function formulaProblems(columns: SheetColumn[], computedRow: ComputedCell[] | undefined): string[] {
  return columns.flatMap((column, columnIndex) => {
    const error = computedRow?.[columnIndex]?.error;
    return error ? [`${column.label}: ${error.code} ${error.explanation}`] : [];
  });
}
