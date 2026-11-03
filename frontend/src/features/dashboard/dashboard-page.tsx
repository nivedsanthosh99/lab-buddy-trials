import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { dashboardApi } from "@/api/dashboard";
import type { ItemSummary } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { Loading, PageHeader } from "@/components/ui/page";
import { useSession } from "@/features/auth/session";
import { ItemList } from "@/features/items/item-list";
import { formatDate } from "@/lib/format";

/** What needs attention today. Lists only appear when they have something in them. */
export function DashboardPage() {
  const { data: session } = useSession();
  const summary = useQuery({ queryKey: ["dashboard"], queryFn: dashboardApi.summary });

  return (
    <>
      <PageHeader title={`Hello, ${session?.user?.display_name ?? ""}`} subtitle="Here's what needs attention." />
      {summary.isPending && <Loading />}
      <ErrorMessage error={summary.error} />
      {summary.data && (
        <div className="grid gap-4 lg:grid-cols-2">
          {summary.data.pending_scan_count > 0 && (
            <Card draft>
              <CardTitle>Scans waiting for details</CardTitle>
              <p><Link className="font-semibold underline" to="/pending">{summary.data.pending_scan_count} scanned tubes</Link> still need a name.</p>
            </Card>
          )}
          <ListCard title="Taken out by you" items={summary.data.taken_out_by_me} />
          <ListCard title="Low on stock" items={summary.data.low_on_stock} chip={() => <Badge tone="warn">Low stock</Badge>} />
          <ListCard
            title={`Expiring within ${summary.data.expiry_warning_days} days`}
            items={summary.data.expiring_soon}
            chip={(item) => <Badge tone={item.expiry_date && item.expiry_date < today() ? "danger" : "warn"}>{item.expiry_date && item.expiry_date < today() ? "Expired" : `Expires ${formatDate(item.expiry_date)}`}</Badge>}
          />
          {summary.data.nearly_full_boxes.length > 0 && (
            <Card>
              <CardTitle>Nearly full boxes</CardTitle>
              <ul className="flex flex-col gap-1 text-small">
                {summary.data.nearly_full_boxes.map((box) => (
                  <li key={box.id}><Link className="underline" to={`/storage/${box.id}`}>{box.name}</Link> · {box.filled} of {box.capacity} slots</li>
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <CardTitle>Quick start</CardTitle>
            <ul className="flex flex-col gap-1 text-small">
              <li><Link className="underline" to="/search">Find a tube</Link></li>
              <li><Link className="underline" to="/scan">Scan a QR code or barcode</Link></li>
              <li><Link className="underline" to="/storage">Browse storage</Link></li>
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function ListCard({ title, items, chip }: { title: string; items: ItemSummary[]; chip?: (item: ItemSummary) => ReactNode }) {
  if (items.length === 0) return null;
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      <ItemList items={items} statusChipFor={chip} />
    </Card>
  );
}
