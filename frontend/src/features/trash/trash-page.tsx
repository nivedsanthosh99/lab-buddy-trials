import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { itemsApi } from "@/api/items";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState, Loading, PageHeader } from "@/components/ui/page";
import { formatDate } from "@/lib/format";

/** Nothing is ever deleted for good: trashed items can be restored for 30 days. */
export function TrashPage() {
  const queryClient = useQueryClient();
  const trash = useQuery({ queryKey: ["items", "trash"], queryFn: () => itemsApi.trash() });
  const restore = useMutation({
    mutationFn: (itemId: number) => itemsApi.act(itemId, "restore"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] }),
  });

  return (
    <>
      <PageHeader title="Trash" subtitle="Items moved to the trash in the last 30 days." />
      {trash.isPending && <Loading />}
      <ErrorMessage error={trash.error ?? restore.error} />
      {trash.data?.results.length === 0 && <EmptyState>The trash is empty.</EmptyState>}
      <ul className="divide-y divide-line rounded-card border border-line bg-surface">
        {trash.data?.results.map((item) => (
          <li key={item.id} className="flex items-center gap-3 p-3">
            <div className="flex-1">
              <p className="font-semibold">{item.name}</p>
              <p className="text-sm text-ink-muted">{item.location?.breadcrumb.join(" › ") ?? "No location"} · expires {formatDate(item.expiry_date) || "—"}</p>
            </div>
            <Button variant="secondary" onClick={() => restore.mutate(item.id)}>Restore</Button>
          </li>
        ))}
      </ul>
    </>
  );
}
