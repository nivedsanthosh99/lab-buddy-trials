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
        <li key={event.id} className="border-l-2 border-line pl-3">
          <p className="text-sm font-semibold">{event.summary}</p>
          <p className="text-xs text-ink-muted">
            {event.actor_name ?? "Lab Buddy"} · {formatDateTime(event.created_at)}
            {event.reason && ` · “${event.reason}”`}
          </p>
        </li>
      ))}
    </ol>
  );
}
