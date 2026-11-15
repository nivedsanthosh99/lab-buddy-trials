import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { itemsApi } from "@/api/items";
import { Card, CardTitle } from "@/components/ui/card";

/** "Made from" and "aliquots". Hidden when there's nothing to show. */
export function ItemRelatives({ itemId }: { itemId: number }) {
  const relatives = useQuery({ queryKey: ["item-relatives", itemId], queryFn: () => itemsApi.relatives(itemId) });
  const madeFrom = relatives.data?.made_from ?? [];
  const madeInto = relatives.data?.made_into ?? [];
  if (madeFrom.length === 0 && madeInto.length === 0) return null;

  return (
    <Card>
      <CardTitle>Related tubes</CardTitle>
      {madeFrom.map((parent) => (
        <p key={parent.id} className="text-small">Made from <Link className="font-semibold underline" to={`/items/${parent.id}`}>{parent.name}</Link></p>
      ))}
      {madeInto.length > 0 && (
        <>
          <p className="mt-2 text-small font-semibold">Made into {madeInto.length}:</p>
          <ul className="mt-1 flex flex-wrap gap-2">
            {madeInto.map((child) => (
              <li key={child.id}><Link className="rounded-md border border-border px-2 py-1 text-small hover:border-primary" to={`/items/${child.id}`}>{child.name}{child.location?.slot_name ? ` · ${child.location.slot_name}` : ""}</Link></li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
