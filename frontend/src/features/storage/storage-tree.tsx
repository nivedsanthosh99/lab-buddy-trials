import { ChevronDown, ChevronRight, Lock } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import type { StorageNode } from "@/api/types";

import { kindLabel } from "./storage-labels";

type StorageTreeProps = { nodes: StorageNode[]; childrenOf: (parentId: number | null) => StorageNode[] };

/** Freezers, racks and boxes as a list you can open and close. */
export function StorageTree({ nodes, childrenOf }: StorageTreeProps) {
  return (
    <ul role="tree" aria-label="Storage" className="flex flex-col gap-1">
      {nodes.map((node) => (
        <TreeRow key={node.id} node={node} childrenOf={childrenOf} />
      ))}
    </ul>
  );
}

function TreeRow({ node, childrenOf }: { node: StorageNode; childrenOf: StorageTreeProps["childrenOf"] }) {
  const children = childrenOf(node.id);
  const [isOpen, setIsOpen] = useState(node.depth < 1);
  const isPlaceholder = node.access === "private_placeholder";

  return (
    <li role="treeitem" aria-expanded={children.length ? isOpen : undefined} aria-selected={false}>
      <div className="flex items-center gap-1">
        {children.length > 0 ? (
          <button type="button" aria-label={isOpen ? `Close ${node.name}` : `Open ${node.name}`} className="rounded p-1 hover:bg-muted" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <ChevronDown aria-hidden className="h-4 w-4" /> : <ChevronRight aria-hidden className="h-4 w-4" />}
          </button>
        ) : (
          <span className="w-6" />
        )}
        {isPlaceholder ? (
          <span className="flex items-center gap-2 rounded-md border border-dashed border-input px-2 py-1 text-small text-muted-foreground">
            <Lock aria-hidden className="h-3.5 w-3.5" /> {node.name} ({node.item_count} items)
          </span>
        ) : node.access === "navigation_only" ? (
          <span className="px-2 py-1 text-small text-muted-foreground">{node.name}</span>
        ) : (
          <Link to={`/storage/${node.id}`} className="flex items-baseline gap-2 rounded-md px-2 py-1 hover:bg-muted">
            <span className="font-semibold">{node.name}</span>
            <span className="text-caption text-muted-foreground">
              {kindLabel(node.kind)}
              {node.temperature_label ? ` · ${node.temperature_label}` : ""}
              {node.capacity ? ` · ${node.item_count}/${node.capacity}` : node.item_count ? ` · ${node.item_count} items` : ""}
            </span>
          </Link>
        )}
      </div>
      {isOpen && children.length > 0 && (
        <ul role="group" className="ml-5 border-l border-border pl-2">
          {children.map((child) => (
            <TreeRow key={child.id} node={child} childrenOf={childrenOf} />
          ))}
        </ul>
      )}
    </li>
  );
}
