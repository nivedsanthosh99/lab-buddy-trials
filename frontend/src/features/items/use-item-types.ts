import { useQuery } from "@tanstack/react-query";

import { itemsApi } from "@/api/items";

export function useItemTypes() {
  return useQuery({ queryKey: ["item-types"], queryFn: itemsApi.itemTypes, staleTime: 5 * 60_000 });
}
