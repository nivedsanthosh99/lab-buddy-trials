import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { transferApi, type SheetResult, type SheetRowToSave } from "@/api/transfer";

/** A row of the sheet to send, and where it sits in the sheet (to show problems on the right row). */
export type OutgoingRow = { sheetRowIndex: number; row: SheetRowToSave };

/**
 * Checking and saving sheet rows. The server saves nothing unless every row is
 * fine, so problems can be fixed and the sheet sent again without duplicates.
 */
export function useSheetSaving({ onSaved }: { onSaved: (result: SheetResult) => void }) {
  const queryClient = useQueryClient();
  const [serverProblems, setServerProblems] = useState<Record<number, string[]>>({});
  const [places, setPlaces] = useState<Record<number, string>>({});

  const remember = (outgoing: OutgoingRow[], result: SheetResult) => {
    const problemsByRow: Record<number, string[]> = {};
    const placesByRow: Record<number, string> = {};
    result.rows.forEach((rowResult, index) => {
      const sheetRowIndex = outgoing[index]?.sheetRowIndex;
      if (sheetRowIndex === undefined) return;
      if (rowResult.problems.length) problemsByRow[sheetRowIndex] = rowResult.problems;
      if (rowResult.place) placesByRow[sheetRowIndex] = rowResult.place;
    });
    setServerProblems(problemsByRow);
    setPlaces(placesByRow);
  };

  const check = useMutation({
    mutationFn: (outgoing: OutgoingRow[]) => transferApi.checkSheet(outgoing.map((entry) => entry.row)),
    onSuccess: (result, outgoing) => remember(outgoing, result),
  });

  const save = useMutation({
    mutationFn: (outgoing: OutgoingRow[]) => transferApi.saveSheet(outgoing.map((entry) => entry.row)),
    onSuccess: (result, outgoing) => {
      remember(outgoing, result);
      if (result.saved) {
        setServerProblems({});
        setPlaces({});
        void queryClient.invalidateQueries();
        onSaved(result);
      }
    },
  });

  const lastResult = save.data && !save.data.saved ? save.data : check.data;
  const problemRowCount = Object.keys(serverProblems).length;
  return { check, save, serverProblems, places, lastResult, problemRowCount, clearProblems: () => setServerProblems({}) };
}
