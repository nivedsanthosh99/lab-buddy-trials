import { Link } from "react-router";

import type { StorageUnitTile } from "@/api/types";
import { FillBar } from "@/components/data/fill-bar";

/** Every freezer, fridge and dewar in one row. Click one to open it. */
export function StorageStrip({ units }: { units: StorageUnitTile[] }) {
  if (units.length === 0) return null;
  return (
    <section aria-label="Storage" className="mb-6">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-h3">Storage</h2>
        <Link to="/storage" className="text-small">View all ›</Link>
      </div>
      <ul className="flex gap-3 overflow-x-auto pb-1">
        {units.map((unit) => (
          <li key={unit.id} className="min-w-44 flex-1">
            <Link to={`/storage/${unit.id}`} className="lf-card !gap-1.5 !p-4 transition-[transform,box-shadow] duration-[120ms] hover:-translate-y-0.5 hover:shadow-[var(--lf-shadow-md)]">
              <span className="truncate font-bold">{unit.name}</span>
              {/* No temperature sensor, so this is the set point only, never a reading. */}
              {unit.temperature_label && <span className="lf-mono text-caption text-muted-foreground">set {unit.temperature_label}</span>}
              <FillBar used={unit.used} capacity={unit.capacity} />
              <span className="lf-mono text-caption text-muted-foreground">{unit.box_count} {unit.box_count === 1 ? "box" : "boxes"} · {unit.item_count} {unit.item_count === 1 ? "item" : "items"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
