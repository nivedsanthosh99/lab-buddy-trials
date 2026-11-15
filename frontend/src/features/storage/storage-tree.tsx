import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ChevronDown, ChevronRight, Lock } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import { storageApi } from "@/api/storage";
import type { StorageNode } from "@/api/types";
import { cn } from "@/lib/cn";

type StorageTreeProps = {
  nodes: StorageNode[];
  childrenOf: (parentId: number | null) => StorageNode[];
  /** The open location: highlighted, with its parents opened and marked. */
  activeId?: number;
  ancestorIds?: number[];
};

/**
 * Every freezer, rack and box as a tree that opens in place, at any depth:
 * clicking a row shows what's inside it right underneath, down to the tubes
 * in a box. The arrow at the end of a row opens that location's own page.
 */
export function StorageTree({ nodes, childrenOf, activeId, ancestorIds = [] }: StorageTreeProps) {
  return (
    <ul role="tree" aria-label="Storage" className="flex flex-col">
      {nodes.map((node) => (
        <TreeRow key={node.id} node={node} childrenOf={childrenOf} activeId={activeId} ancestorIds={ancestorIds} />
      ))}
    </ul>
  );
}

function TreeRow({ node, childrenOf, activeId, ancestorIds }: { node: StorageNode } & Omit<StorageTreeProps, "nodes">) {
  const children = childrenOf(node.id);
  const isActive = node.id === activeId;
  const isAncestor = ancestorIds?.includes(node.id) ?? false;
  const canOpen = node.access === "full";
  // A box (or pouch) with nothing stored inside it opens to show its tubes.
  const holdsItems = children.length === 0 && canOpen && (node.kind === "box" || node.kind === "pouch") && (node.total_items ?? node.item_count ?? 0) > 0;
  const canExpand = children.length > 0 || holdsItems;
  const [isOpen, setIsOpen] = useState(isAncestor || isActive || node.depth < 1);
  const fillText = node.total_capacity ? `${node.total_used ?? 0}/${node.total_capacity}` : String(node.total_items || node.item_count || "");

  return (
    <li role="treeitem" aria-expanded={canExpand ? isOpen : undefined} aria-selected={isActive}>
      <div
        className={cn(
          "group flex min-h-8 items-center gap-0.5 rounded-sm pr-1 hover:bg-muted/60",
          isActive && "bg-muted font-bold shadow-[inset_3px_0_0_var(--lf-primary)]",
          isAncestor && !isActive && "shadow-[inset_2px_0_0_color-mix(in_oklch,var(--lf-primary)_40%,transparent)]",
        )}
      >
        <button
          type="button"
          disabled={!canExpand}
          aria-label={canExpand ? `${isOpen ? "Close" : "Open"} ${node.name}` : node.name}
          onClick={() => setIsOpen(!isOpen)}
          className="flex min-w-0 flex-1 items-center gap-0.5 rounded-sm py-1 text-left text-small disabled:cursor-default"
        >
          <span className="grid w-6 shrink-0 place-items-center text-muted-foreground">
            {canExpand && (isOpen ? <ChevronDown aria-hidden className="h-3.5 w-3.5" /> : <ChevronRight aria-hidden className="h-3.5 w-3.5" />)}
          </span>
          {node.access === "private_placeholder" && <Lock aria-hidden className="mr-1 h-3 w-3 shrink-0 text-muted-foreground" />}
          <span className={cn("truncate", !canOpen && "text-muted-foreground")}>{node.name}</span>
          <span className="lf-mono ml-auto shrink-0 pl-2 text-caption font-normal text-muted-foreground">{fillText}</span>
        </button>
        {canOpen && (
          <Link
            to={`/storage/${node.id}`}
            aria-label={`Go to ${node.name}`}
            title={`Go to ${node.name}`}
            aria-current={isActive ? "page" : undefined}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-sm text-muted-foreground opacity-60 hover:bg-muted hover:text-primary hover:opacity-100 group-hover:opacity-100"
          >
            <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      {isOpen && children.length > 0 && (
        <ul role="group" className="ml-3 border-l border-border pl-1">
          {children.map((child) => (
            <TreeRow key={child.id} node={child} childrenOf={childrenOf} activeId={activeId} ancestorIds={ancestorIds} />
          ))}
        </ul>
      )}
      {isOpen && holdsItems && <BoxContents box={node} />}
    </li>
  );
}

/** The tubes in a box, in slot order, loaded when the box is opened in the tree. */
function BoxContents({ box }: { box: StorageNode }) {
  const contents = useQuery({ queryKey: ["storage-contents", box.id], queryFn: () => storageApi.contents(box.id) });
  if (contents.isPending) return <p className="ml-9 py-1 text-caption text-muted-foreground">Loading…</p>;
  if (contents.isError) return <p className="ml-9 py-1 text-caption text-muted-foreground">Couldn't load this box.</p>;

  const items = [...contents.data.items].sort(
    (first, second) => (first.location?.slot_row ?? 99) - (second.location?.slot_row ?? 99) || (first.location?.slot_column ?? 99) - (second.location?.slot_column ?? 99),
  );
  return (
    <ul role="group" className="ml-3 border-l border-border pl-1">
      {items.map((item) => {
        const slot = item.location?.slot_name ?? "";
        return (
          <li key={item.id} role="treeitem">
            <Link to={`/items/${item.id}`} className="flex min-h-7 items-center gap-2 rounded-sm py-0.5 pl-7 pr-1 text-small hover:bg-muted/60 hover:text-primary">
              <span className="lf-mono w-8 shrink-0 text-caption text-muted-foreground">{slot}</span>
              <span className="truncate">{item.name}</span>
              <span className="lf-mono ml-auto shrink-0 text-caption text-muted-foreground">{item.short_id}</span>
            </Link>
          </li>
        );
      })}
      {contents.data.hidden_slots.length > 0 && (
        <li className="py-0.5 pl-7 text-caption text-muted-foreground">+ {contents.data.hidden_slots.length} you can't see</li>
      )}
    </ul>
  );
}
