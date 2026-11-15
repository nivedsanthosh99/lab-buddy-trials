import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { Link } from "react-router";

import { liveScansApi } from "@/api/scanning";
import { ErrorMessage } from "@/components/ui/alert";
import { Card, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";

import { SAVED_LISTS_KEY } from "./use-live-scan-list";

/** Lists kept under a name, to look at again, copy or print labels from. */
export function SavedLists({ openListId }: { openListId: number | null }) {
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey: SAVED_LISTS_KEY, queryFn: liveScansApi.saved });
  const remove = useMutation({
    mutationFn: liveScansApi.deleteList,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SAVED_LISTS_KEY }),
  });
  const lists = saved.data?.lists ?? [];
  if (lists.length === 0) return null;

  return (
    <Card className="mt-5" data-tour="live-saved">
      <CardTitle>Saved lists</CardTitle>
      <ErrorMessage error={saved.error ?? remove.error} />
      <table className="data-table">
        <thead><tr><th>Name</th><th>Started</th><th>Scans</th><th aria-label="Delete" /></tr></thead>
        <tbody>
          {lists.map((list) => (
            <tr key={list.id}>
              <td>
                <Link to={`/scan/live?list=${list.id}`} className="font-bold text-foreground hover:underline">{list.name}</Link>
                {list.id === openListId && <span className="ml-2 text-caption text-[var(--lf-success-text)]">open now</span>}
              </td>
              <td className="lf-mono text-muted-foreground">{formatDateTime(list.started_at)}</td>
              <td className="lf-mono">{list.scan_count}</td>
              <td>
                <button
                  type="button"
                  aria-label={`Delete ${list.name}`}
                  onClick={() => window.confirm(`Delete the saved list “${list.name}”? This can't be undone.`) && remove.mutate(list.id)}
                  className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted"
                >
                  <Trash2 aria-hidden className="h-4 w-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
