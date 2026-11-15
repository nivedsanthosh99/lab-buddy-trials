import { Alert } from "@/components/ui/alert";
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
      <div className="flex max-w-3xl flex-col gap-4">
        <Alert tone="warning">
          <p className="font-bold">These settings are shared by the whole lab.</p>
          <p>A change here reaches every item of that type, for everyone: their pages and the forms for adding and editing them. Each change is recorded in the audit log.</p>
        </Alert>
        <ItemTypesCard />
      </div>
    </>
  );
}
