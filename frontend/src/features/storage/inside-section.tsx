import { Lock } from "lucide-react";
import { Link } from "react-router";

import type { StorageNode } from "@/api/types";
import { FillBar } from "@/components/data/fill-bar";
import { Card } from "@/components/ui/card";

import { LayoutBuilder } from "./layout-builder/layout-builder";
import { kindLabel } from "./storage-labels";
import { StorageTree } from "./storage-tree";
import { StorageViewSwitch, useStorageView } from "./storage-view-switch";

/** The locations inside this one: as they sit (with the builder), as a list, or as a tree. */
export function InsideSection({ parent, children, childrenOf, canEdit }: { parent: StorageNode; children: StorageNode[]; childrenOf: (parentId: number | null) => StorageNode[]; canEdit: boolean }) {
  const [view, setView] = useStorageView();
  return (
    <section aria-label="Inside">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lead font-bold">Inside</h2>
        <StorageViewSwitch view={view} onChange={setView} />
      </div>
      {view === "layout" && (
        <div className="w-fit max-w-full rounded-lg border border-border bg-muted/40">
          <LayoutBuilder parent={parent} children={children} childrenOf={childrenOf} canEdit={canEdit} />
        </div>
      )}
      {view === "list" && <StorageTable nodes={children} />}
      {view === "tree" && (
        <Card className="!p-2">
          <StorageTree nodes={children} childrenOf={childrenOf} />
        </Card>
      )}
    </section>
  );
}

/** Locations as a table: name, kind, how full, ID. */
export function StorageTable({ nodes }: { nodes: StorageNode[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table className="data-table">
        <thead>
          <tr><th>Name</th><th>Kind</th><th className="w-56">Fill</th><th>ID</th></tr>
        </thead>
        <tbody>
          {nodes.map((child) => (
            <tr key={child.id}>
              <td>
                {child.access === "full" ? (
                  <Link to={`/storage/${child.id}`} className="font-bold text-foreground hover:underline">{child.name}</Link>
                ) : (
                  <span className="text-muted-foreground"><Lock aria-hidden className="mr-1 inline h-3.5 w-3.5" />{child.name}</span>
                )}
              </td>
              <td className="text-muted-foreground">{kindLabel(child.kind)}</td>
              <td>
                {/* A bar only where sizes are known; anything else shows a plain count. */}
                <FillBar used={child.total_used ?? null} capacity={child.total_capacity ?? null} countWhenUnknown={`${child.total_items ?? child.item_count ?? 0} items`} />
              </td>
              <td className="lf-mono text-muted-foreground">{child.short_id ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
