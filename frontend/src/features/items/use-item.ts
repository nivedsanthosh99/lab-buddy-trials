import { useQuery, useQueryClient } from "@tanstack/react-query";

import { itemsApi } from "@/api/items";
import type { ItemDetail } from "@/api/types";

export function itemQueryKey(itemId: number) {
  return ["item", itemId];
}

export function useItem(itemId: number) {
  return useQuery({ queryKey: itemQueryKey(itemId), queryFn: () => itemsApi.get(itemId) });
}

/** After an action, show the new item at once and refresh lists that may include it. */
export function useItemUpdated() {
  const queryClient = useQueryClient();
  return (updatedItem: ItemDetail) => {
    queryClient.setQueryData(itemQueryKey(updatedItem.id), updatedItem);
    void queryClient.invalidateQueries({ queryKey: ["item-history", updatedItem.id] });
    void queryClient.invalidateQueries({ queryKey: ["storage-contents"] });
    void queryClient.invalidateQueries({ queryKey: ["items"] });
    void queryClient.invalidateQueries({ queryKey: ["storage-tree"] });
  };
}
