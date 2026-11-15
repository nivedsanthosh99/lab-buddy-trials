import { useQuery } from "@tanstack/react-query";

import { storageApi } from "@/api/storage";
import type { StorageNode } from "@/api/types";

export const STORAGE_TREE_KEY = ["storage-tree"];

export function useStorageTree() {
  const query = useQuery({ queryKey: STORAGE_TREE_KEY, queryFn: storageApi.tree });
  const nodes = query.data ?? [];
  // Children in the order they sit in the layout: row by row, left to right.
  const childrenOf = (parentId: number | null) =>
    nodes.filter((node) => node.parent === parentId).sort(byLayoutPlace);
  // A node whose parent isn't in the list is shown at the top.
  const knownIds = new Set(nodes.map((node) => node.id));
  const topLevel = nodes.filter((node) => node.parent === null || !knownIds.has(node.parent));
  return { ...query, nodes, childrenOf, topLevel };
}

/** Full-access boxes and pouches, for "move to…" and "import into…" pickers. */
export function containersFrom(nodes: StorageNode[]) {
  return nodes.filter((node) => node.access === "full" && (node.kind === "box" || node.kind === "pouch"));
}

export function pathName(nodes: StorageNode[], node: StorageNode): string {
  const nodesById = new Map(nodes.map((knownNode) => [knownNode.id, knownNode]));
  const names: string[] = [];
  let current: StorageNode | undefined = node;
  while (current) {
    names.unshift(current.name);
    current = current.parent ? nodesById.get(current.parent) : undefined;
  }
  return names.join(" › ");
}

function byLayoutPlace(first: StorageNode, second: StorageNode): number {
  const rowDifference = (first.layout_row ?? Infinity) - (second.layout_row ?? Infinity);
  if (rowDifference) return rowDifference;
  return (first.layout_column ?? Infinity) - (second.layout_column ?? Infinity) || 0;
}
