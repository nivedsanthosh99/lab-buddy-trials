import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

import { StorageTree } from "./storage-tree";
import { useStorageTree } from "./use-storage-tree";

/** Storage pages: the tree in a 232 px rail on the left, the location on the right. */
export function StorageLayout({ activeId, ancestorIds, children }: { activeId?: number; ancestorIds?: number[]; children: ReactNode }) {
  const tree = useStorageTree();
  return (
    <div className="flex flex-col gap-6 xl:flex-row">
      {tree.topLevel.length > 0 && (
        <Card className="!gap-0 !p-2 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:w-[232px] xl:shrink-0 xl:self-start xl:overflow-y-auto">
          <p className="px-2 pb-1 pt-1 text-caption font-bold uppercase tracking-wider text-muted-foreground">All storage</p>
          <StorageTree nodes={tree.topLevel} childrenOf={tree.childrenOf} activeId={activeId} ancestorIds={ancestorIds} />
        </Card>
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
