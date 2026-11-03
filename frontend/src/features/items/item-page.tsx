import { LocationPath, SampleId } from "@labfetch/ui";
import { Lock, Pencil, Printer } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Loading, PageHeader } from "@/components/ui/page";
import { usePermissions, useSession } from "@/features/auth/session";
import { formatDate, formatQuantity } from "@/lib/format";

import { EditItemDialog } from "./edit-item-dialog";
import { ItemActions } from "./item-actions";
import { ItemHistory } from "./item-history";
import { ItemRelatives } from "./item-relatives";
import { PublicLinksCard } from "./public-links-card";
import { StatusBadge } from "./status-badge";
import { useItem } from "./use-item";
import { useItemTypes } from "./use-item-types";

export function ItemPage() {
  const itemId = Number(useParams().itemId);
  const item = useItem(itemId);
  const itemTypes = useItemTypes();
  const { data: session } = useSession();
  const permissions = usePermissions();
  const [isEditing, setIsEditing] = useState(false);

  if (item.isPending) return <Loading />;
  if (item.isError) return <ErrorMessage error={item.error} />;

  const details = item.data;
  const location = details.location;
  const canEdit = permissions.hasAnywhere("items.edit_any") || (permissions.hasAnywhere("items.edit_own") && details.owner === session?.user?.id);
  const fieldLabels = new Map(itemTypes.data?.flatMap((itemType) => itemType.field_definitions.map((field) => [field.key, field.label] as const)));

  const facts: [string, string][] = [
    ["Type", details.item_type_name ?? ""],
    ["Owner", details.owner_name],
    ["Concentration", details.concentration],
    ["Quantity", formatQuantity(details.quantity, details.quantity_unit)],
    ["Expires", formatDate(details.expiry_date)],
    ["Lot", details.lot_details ? [details.lot_details.lot_number, details.lot_details.vendor].filter(Boolean).join(" · ") : ""],
    ["Barcode", details.external_barcode],
    ["Other names", details.aliases.join(", ")],
    ...Object.entries(details.field_values).map(([key, value]) => [fieldLabels.get(key) ?? key, value] as [string, string]),
    ["Added", formatDate(details.created_at)],
  ];

  return (
    <>
      <PageHeader
        title={details.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={details.status} />
            {details.is_low_on_stock && <Badge tone="warn">Low on stock</Badge>}
            {details.visibility !== "organization" && <Badge tone="warn"><Lock aria-hidden className="h-3 w-3" /> {details.visibility === "private" ? "Private" : "Some groups only"}</Badge>}
            <SampleId value={details.short_id} />
          </span>
        }
        actions={
          <>
            <Link to={`/labels?items=${details.id}`}><Button variant="secondary"><Printer aria-hidden className="h-4 w-4" /> Print label</Button></Link>
            {canEdit && !details.deleted_at && <Button variant="secondary" onClick={() => setIsEditing(true)}><Pencil aria-hidden className="h-4 w-4" /> Edit</Button>}
          </>
        }
      />
      {details.deleted_at && <div className="mb-4"><Alert tone="error">This item is in the trash since {formatDate(details.deleted_at)}.</Alert></div>}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardTitle>Where it is</CardTitle>
            {location ? (
              <Link
                className="flex flex-wrap items-center gap-3 hover:underline"
                to={`/storage/${location.storage_node_id}${location.slot_name ? `?found=${encodeURIComponent(location.slot_name)}` : ""}`}
              >
                <LocationPath className="text-lead" segments={location.slot_name ? [...location.breadcrumb, location.slot_name] : location.breadcrumb} />
                <span className="text-small text-primary">Show in box</span>
              </Link>
            ) : (
              <p className="text-muted-foreground">No location yet.</p>
            )}
          </Card>
          <Card>
            <CardTitle>Details</CardTitle>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-small">
              {facts.filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className="contents"><dt className="text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>
              ))}
            </dl>
            {details.notes && <p className="mt-4 whitespace-pre-wrap text-small">{details.notes}</p>}
          </Card>
          <ItemRelatives itemId={details.id} />
          <Card>
            <CardTitle>History</CardTitle>
            <ItemHistory itemId={details.id} />
          </Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card><ItemActions item={details} canEdit={canEdit} /></Card>
          {canEdit && !details.deleted_at && <PublicLinksCard itemId={details.id} />}
        </div>
      </div>
      {isEditing && <EditItemDialog item={details} open={isEditing} onOpenChange={setIsEditing} />}
    </>
  );
}
