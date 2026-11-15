import { LocationPath, SampleId } from "@labfetch/ui";
import { Lock, Pencil } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { TypePill } from "@/components/data/type-pill";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AddToQueueButton } from "@/features/labels/queue/add-to-queue";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Loading, PageHeader } from "@/components/ui/page";
import { usePermissions, useSession } from "@/features/auth/session";
import { ItemStateChip } from "@/features/search/results-table";
import { formatDate, formatQuantity } from "@/lib/format";

import { EditItemDialog } from "./edit-item-dialog";
import { ItemActions } from "./item-actions";
import { ItemHistory } from "./item-history";
import { ItemRelatives } from "./item-relatives";
import { Fact } from "./item-side-panel";
import { LocationTrail } from "./location-trail";
import { PublicLinksCard } from "./public-links-card";
import { QrBlock } from "./qr-block";
import { useItem } from "./use-item";
import { useItemTypes } from "./use-item-types";

type Tab = "overview" | "related" | "history";

/** What it is, where exactly, where it came from, and who touched it. */
export function ItemPage() {
  const itemId = Number(useParams().itemId);
  const item = useItem(itemId);
  const itemTypes = useItemTypes();
  const { data: session } = useSession();
  const permissions = usePermissions();
  const [isEditing, setIsEditing] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");

  if (item.isPending) return <Loading />;
  if (item.isError) return <ErrorMessage error={item.error} />;

  const details = item.data;
  const location = details.location;
  const canEdit = permissions.hasAnywhere("items.edit_any") || (permissions.hasAnywhere("items.edit_own") && details.owner === session?.user?.id);
  const fieldLabels = new Map(itemTypes.data?.flatMap((itemType) => itemType.field_definitions.map((field) => [field.key, field.label] as const)));
  const subLine = [
    details.lot_details?.vendor,
    details.lot_details?.catalog_number && `#${details.lot_details.catalog_number}`,
    details.lot_details && `lot ${details.lot_details.lot_number}`,
    formatQuantity(details.quantity, details.quantity_unit),
    details.concentration,
  ].filter(Boolean).join(" · ");

  return (
    <>
      <PageHeader
        above={location && <Link to={`/storage/${location.storage_node_id}?found=${encodeURIComponent(location.slot_name)}`}>‹ Back to {location.breadcrumb.join(" / ")}</Link>}
        title={
          <span className="flex flex-wrap items-center gap-3" data-tour="item-header">
            <TypePill presetKey={details.item_type_preset} name={details.item_type_name} />
            {details.name}
          </span>
        }
        actions={
          <>
            {!details.deleted_at && <AddToQueueButton itemIds={[details.id]} />}
            {canEdit && !details.deleted_at && <Button onClick={() => setIsEditing(true)}><Pencil aria-hidden className="h-4 w-4" /> Edit</Button>}
          </>
        }
      />
      {details.deleted_at && <div className="mb-4"><Alert tone="error">This item is in the trash since {formatDate(details.deleted_at)}.</Alert></div>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="!grid-cols-[1fr_auto] items-start">
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <ItemStateChip item={details} />
                {details.is_low_on_stock && <Badge tone="warn">Low stock</Badge>}
                {details.visibility !== "organization" && <Badge tone="warn"><Lock aria-hidden className="h-3 w-3" /> {details.visibility === "private" ? "Private" : "Some groups only"}</Badge>}
                <SampleId value={details.short_id} />
              </div>
              {subLine && <p className="lf-mono text-small text-muted-foreground">{subLine}</p>}
              {location && <LocationPath className="text-body" segments={location.slot_name ? [...location.breadcrumb, location.slot_name] : location.breadcrumb} />}
            </div>
            <QrBlock itemId={details.id} shortId={details.short_id} />
          </Card>

          <div role="tablist" aria-label="Item record" className="flex gap-1 border-b border-border">
            {([["overview", "Overview"], ["related", "Related tubes"], ["history", "History"]] as const).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`-mb-px border-b-2 px-3 py-2 text-small ${tab === key ? "border-primary font-bold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "overview" && (
            <div className="flex flex-col gap-5" role="tabpanel">
              <Card>
                <CardTitle>Where it is</CardTitle>
                <div data-tour="item-location"><LocationTrail item={details} /></div>
              </Card>
              <Card>
                <CardTitle>Details</CardTitle>
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-small sm:grid-cols-[auto_1fr_auto_1fr]">
                  <Fact label="Record ID" value={details.short_id} mono />
                  <Fact label="Added" value={formatDate(details.created_at)} mono />
                  <Fact label="Type" value={details.item_type_name} />
                  <Fact label="Owner" value={details.owner_name} />
                  <Fact label="Concentration" value={details.concentration} mono />
                  <Fact label="On hand" value={formatQuantity(details.quantity, details.quantity_unit)} mono />
                  <Fact label="Vendor" value={details.lot_details?.vendor} />
                  <Fact label="Lot" value={details.lot_details?.lot_number} mono />
                  <Fact label="Expiry" value={formatDate(details.expiry_date)} mono />
                  <Fact label="Barcode" value={details.external_barcode} mono />
                  <Fact label="Other names" value={details.aliases.join(", ")} />
                  {Object.entries(details.field_values).map(([key, value]) => (
                    <Fact key={key} label={fieldLabels.get(key) ?? key} value={value} />
                  ))}
                </dl>
                {details.notes && <p className="max-w-[68ch] whitespace-pre-wrap text-small">{details.notes}</p>}
              </Card>
            </div>
          )}
          {tab === "related" && (
            <div role="tabpanel">
              <ItemRelatives itemId={details.id} />
              <p className="mt-3 text-small text-muted-foreground">Aliquots and anything this was made from show here. Use Aliquot to split a tube.</p>
            </div>
          )}
          {tab === "history" && (
            <Card role="tabpanel">
              <ItemHistory itemId={details.id} />
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <Card data-tour="item-actions"><ItemActions item={details} canEdit={canEdit} /></Card>
          {canEdit && !details.deleted_at && <PublicLinksCard itemId={details.id} />}
        </div>
      </div>
      {isEditing && <EditItemDialog item={details} open={isEditing} onOpenChange={setIsEditing} />}
    </>
  );
}
