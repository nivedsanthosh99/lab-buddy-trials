import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Boxes, X } from "lucide-react";
import { Link } from "react-router";

import { labelsApi, type LabelQueueEntry } from "@/api/labels";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";

import { LABEL_QUEUE_KEY } from "./use-label-queue";

/** What's in the queue, in print order, with a way to take things out. */
export function QueueList({ entries }: { entries: LabelQueueEntry[] }) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: (entryIds: number[]) => labelsApi.removeFromQueue(entryIds),
    onSuccess: (updated) => queryClient.setQueryData(LABEL_QUEUE_KEY, updated),
  });
  const clear = useMutation({
    mutationFn: labelsApi.clearQueue,
    onSuccess: (updated) => queryClient.setQueryData(LABEL_QUEUE_KEY, updated),
  });

  return (
    <Card className="flex flex-col gap-2" data-tour="label-queue-list">
      <div className="flex items-center justify-between gap-2">
        <CardTitle>In the queue ({entries.length})</CardTitle>
        <Button size="small" variant="ghost" disabled={clear.isPending} onClick={() => clear.mutate()}>Clear all</Button>
      </div>
      <ErrorMessage error={remove.error ?? clear.error} />
      <ol className="flex max-h-[28rem] flex-col overflow-y-auto">
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-center gap-2 border-b border-border py-1.5 text-small last:border-0">
            <span className="min-w-0 flex-1">
              <Link
                to={entry.kind === "item" ? `/items/${entry.item_id}` : `/storage/${entry.storage_node_id}`}
                className="flex items-center gap-1.5 truncate font-bold text-foreground hover:underline"
              >
                {entry.kind === "storage" && <Boxes aria-label="Location" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
                {entry.name}
              </Link>
              <span className="lf-mono block truncate text-caption text-muted-foreground">{entry.short_id}{entry.place ? ` · ${entry.place}` : ""}</span>
            </span>
            <button
              type="button"
              aria-label={`Take ${entry.name} off the queue`}
              disabled={remove.isPending}
              onClick={() => remove.mutate([entry.id])}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted"
            >
              <X aria-hidden className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ol>
    </Card>
  );
}
