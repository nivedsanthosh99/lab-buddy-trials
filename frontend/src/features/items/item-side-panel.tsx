import { LocationPath, SampleId } from "@labfetch/ui";
import { Link } from "react-router";

import { TypePill } from "@/components/data/type-pill";
import { ErrorMessage } from "@/components/ui/alert";
import { Loading } from "@/components/ui/page";
import { SidePanel } from "@/components/ui/side-panel";
import { AddToQueueButton } from "@/features/labels/queue/add-to-queue";
import { usePermissions, useSession } from "@/features/auth/session";
import { formatDate, formatQuantity } from "@/lib/format";

import { ItemActions } from "./item-actions";
import { StatusBadge } from "./status-badge";
import { useItem } from "./use-item";

/** A tube's summary and actions, opened from a box without leaving it. */
export function ItemSidePanel({ itemId, onClose }: { itemId: number; onClose: () => void }) {
  const item = useItem(itemId);
  const { data: session } = useSession();
  const permissions = usePermissions();
  const details = item.data;
  const canEdit = !!details && (permissions.hasAnywhere("items.edit_any") || (permissions.hasAnywhere("items.edit_own") && details.owner === session?.user?.id));

  return (
    <SidePanel
      title={details ? <span className="flex flex-wrap items-center gap-2"><span className="lf-mono text-small text-muted-foreground">{details.location?.storage_node_name} · {details.location?.slot_name}</span></span> : "Item"}
      onClose={onClose}
      footer={details && <Link to={`/items/${details.id}`} className="text-small font-bold">Open full record ›</Link>}
    >
      {item.isPending && <Loading />}
      <ErrorMessage error={item.error} />
      {details && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-start gap-2">
            <TypePill presetKey={details.item_type_preset} name={details.item_type_name} />
            <h2 className="text-h3">{details.name}</h2>
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={details.status} /><SampleId value={details.short_id} /></div>
            {!details.deleted_at && <AddToQueueButton itemIds={[details.id]} size="small" />}
            {details.location && <LocationPath segments={details.location.slot_name ? [...details.location.breadcrumb, details.location.slot_name] : details.location.breadcrumb} />}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 border-y border-border py-3 text-small">
            <Fact label="On hand" value={formatQuantity(details.quantity, details.quantity_unit)} mono />
            <Fact label="Concentration" value={details.concentration} mono />
            <Fact label="Lot" value={details.lot_details ? [details.lot_details.lot_number, details.lot_details.vendor].filter(Boolean).join(" · ") : ""} mono />
            <Fact label="Owner" value={details.owner_name} />
            <Fact label="Expiry" value={formatDate(details.expiry_date)} mono />
          </dl>
          <ItemActions item={details} canEdit={canEdit} />
        </div>
      )}
    </SidePanel>
  );
}

/** One row of facts. An empty value shows "—", never a blank. */
export function Fact({ label, value, mono = false }: { label: string; value: string | null | undefined; mono?: boolean }) {
  return (
    <div className="contents">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={mono ? "lf-mono break-words" : "break-words"}>{value || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}
