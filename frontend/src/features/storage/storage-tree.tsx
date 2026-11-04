import { ChevronDown, ChevronRight, Lock } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import type { StorageNode } from "@/api/types";
import { cn } from "@/lib/cn";

type StorageTreeProps = {
  nodes: StorageNode[];
  childrenOf: (parentId: number | null) => StorageNode[];
  /** The open location: highlighted, with its parents opened and marked. */
  activeId?: number;
  ancestorIds?: number[];
};

/** Every freezer, rack and box as a tree you can open and close, at any depth. */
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
  const [isOpen, setIsOpen] = useState(isAncestor || isActive || node.depth < 1);
  const isPlaceholder = node.access === "private_placeholder";
  const fillText = node.total_capacity ? `${node.total_used ?? 0}/${node.total_capacity}` : String(node.total_items || node.item_count || "");

  return (
    <li role="treeitem" aria-expanded={children.length ? isOpen : undefined} aria-selected={isActive}>
      <div
        className={cn(
          "flex min-h-8 items-center gap-0.5 rounded-sm pr-1",
          isActive && "bg-muted font-bold shadow-[inset_3px_0_0_var(--lf-primary)]",
          isAncestor && !isActive && "shadow-[inset_2px_0_0_color-mix(in_oklch,var(--lf-primary)_40%,transparent)]",
        )}
      >
        {children.length > 0 ? (
          <button type="button" aria-label={isOpen ? `Close ${node.name}` : `Open ${node.name}`} className="grid h-7 w-6 shrink-0 place-items-center rounded-sm hover:bg-muted" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <ChevronDown aria-hidden className="h-3.5 w-3.5" /> : <ChevronRight aria-hidden className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <span className="w-6 shrink-0" />
        )}
        {isPlaceholder ? (
          <span className="flex items-center gap-1.5 truncate text-small text-muted-foreground"><Lock aria-hidden className="h-3 w-3" /> {node.name}</span>
        ) : node.access === "navigation_only" ? (
          <span className="truncate text-small text-muted-foreground">{node.name}</span>
        ) : (
          <Link to={`/storage/${node.id}`} className="flex min-w-0 flex-1 items-baseline justify-between gap-2 text-small text-foreground hover:text-primary" aria-current={isActive ? "page" : undefined}>
            <span className="truncate">{node.name}</span>
            <span className="lf-mono shrink-0 text-caption font-normal text-muted-foreground">{fillText}</span>
          </Link>
        )}
        {isPlaceholder && <span className="lf-mono ml-auto text-caption text-muted-foreground">{node.total_items ?? node.item_count}</span>}
      </div>
      {isOpen && children.length > 0 && (
        <ul role="group" className="ml-3 border-l border-border pl-1">
          {children.map((child) => (
            <TreeRow key={child.id} node={child} childrenOf={childrenOf} activeId={activeId} ancestorIds={ancestorIds} />
          ))}
        </ul>
      )}
    </li>
  );
}
