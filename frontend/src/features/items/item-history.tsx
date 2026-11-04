import { useQuery } from "@tanstack/react-query";

import { itemsApi } from "@/api/items";
import { Loading } from "@/components/ui/page";
import { formatDateTime } from "@/lib/format";

/** Everything that happened to the item, newest first. Written automatically. */
export function ItemHistory({ itemId }: { itemId: number }) {
  const history = useQuery({ queryKey: ["item-history", itemId], queryFn: () => itemsApi.history(itemId) });
  if (history.isPending) return <Loading what="Loading history" />;
  return (
    <ol className="flex flex-col gap-3">
      {history.data?.map((event) => (
        <li key={event.id} className="border-l-2 border-border pl-3">
          <p className="text-small font-semibold">{event.summary}</p>
          <p className="text-caption text-muted-foreground">
            {event.actor_name ?? "LabFetch"} · <span className="lf-mono">{formatDateTime(event.created_at)}</span>
            {event.reason && ` · “${event.reason}”`}
          </p>
        </li>
      ))}
    </ol>
  );
}
