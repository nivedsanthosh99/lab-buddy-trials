import { PageHeader } from "@/components/ui/page";

import { ItemTypesCard } from "./item-types-card";
import { useItemTypes } from "./use-item-types";

/** Item types and their extra fields, for people allowed to manage them (Work › Item types). */
export function ItemTypesPage() {
  const itemTypes = useItemTypes();
  const count = itemTypes.data?.length ?? 0;
  return (
    <>
      <PageHeader
        title="Item types"
        meta={`${count} ${count === 1 ? "type" : "types"}`}
        subtitle="What kinds of things the lab keeps, and the extra details each kind can record. Extra fields are never required."
      />
      <div className="max-w-3xl">
        <ItemTypesCard />
      </div>
    </>
  );
}
