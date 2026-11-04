import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

import type { Dashboard } from "@/api/types";
import { Card } from "@/components/ui/card";

type AttentionRow = { glyph: string; colour: string; title: string; detail: string; to: string };

/** Everything that needs doing, each row a working link. */
export function NeedsAttention({ summary }: { summary: Dashboard }) {
  const { stats } = summary;
  const rows: AttentionRow[] = [];
  if (stats.expiring) {
    rows.push({ glyph: "◷", colour: "var(--lf-warning)", title: `${stats.expiring} ${stats.expiring === 1 ? "item" : "items"} expiring or expired`, detail: `within ${summary.expiry_warning_days} days`, to: "/search?flag=expiring" });
  }
  if (stats.low_on_stock) {
    rows.push({ glyph: "◑", colour: "var(--lf-warning)", title: `${stats.low_on_stock} below their low-stock level`, detail: summary.low_on_stock.slice(0, 3).map((item) => item.name).join(" · "), to: "/search?flag=low_stock" });
  }
  if (stats.pending_scans) {
    rows.push({ glyph: "⧗", colour: "var(--lf-info)", title: `${stats.pending_scans} scanned ${stats.pending_scans === 1 ? "tube needs" : "tubes need"} details`, detail: "scanned at the freezer, not yet named", to: "/pending" });
  }
  for (const box of summary.nearly_full_boxes.slice(0, 3)) {
    rows.push({ glyph: "▲", colour: "var(--lf-warning)", title: `${box.name} is nearly full`, detail: `${box.filled} / ${box.capacity} slots used`, to: `/storage/${box.id}` });
  }
  for (const item of summary.taken_out_by_me.slice(0, 3)) {
    rows.push({ glyph: "⇩", colour: "var(--lf-primary)", title: `You took out ${item.name}`, detail: "put it back, or mark it used up", to: `/items/${item.id}` });
  }

  return (
    <Card className="!gap-2">
      <h2 className="text-h3">Needs attention <span className="lf-mono text-small font-normal text-muted-foreground">· {rows.length} open</span></h2>
      {rows.length === 0 ? (
        <p className="py-4 text-center"><span className="font-bold">✓ Nothing needs attention.</span></p>
      ) : (
        <ul className="-mx-2">
          {rows.map((row) => (
            <li key={row.title}>
              <Link to={row.to} className="group flex items-start gap-3 rounded-md px-2 py-2.5 hover:bg-muted">
                <span aria-hidden className="mt-0.5 w-4 text-center" style={{ color: row.colour }}>{row.glyph}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{row.title}</span>
                  {row.detail && <span className="block truncate text-small text-muted-foreground">{row.detail}</span>}
                </span>
                <ChevronRight aria-hidden className="mt-0.5 h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
