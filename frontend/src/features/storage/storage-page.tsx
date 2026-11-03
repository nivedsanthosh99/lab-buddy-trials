import { Plus } from "lucide-react";
import { useState } from "react";

import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, Loading, PageHeader } from "@/components/ui/page";
import { usePermissions } from "@/features/auth/session";

import { AddStorageDialog } from "./add-storage-dialog";
import { StorageTree } from "./storage-tree";
import { useStorageTree } from "./use-storage-tree";

export function StoragePage() {
  const tree = useStorageTree();
  const permissions = usePermissions();
  const [isAdding, setIsAdding] = useState(false);
  const canAddUnits = permissions.hasLabWide("storage.edit_units");

  return (
    <>
      <PageHeader
        title="Storage"
        subtitle="Freezers, fridges and shelves, and everything inside them."
        actions={canAddUnits && <Button variant="primary" onClick={() => setIsAdding(true)}><Plus aria-hidden className="h-4 w-4" /> Add storage</Button>}
      />
      {tree.isPending && <Loading />}
      <ErrorMessage error={tree.error} />
      {tree.isSuccess && tree.topLevel.length === 0 && (
        <EmptyState title="No storage yet" description={canAddUnits ? "Add your first freezer with “Add storage”. A ready-made layout takes under a minute." : "Ask an admin to add your lab's freezers."} />
      )}
      {tree.topLevel.length > 0 && (
        <Card>
          <StorageTree nodes={tree.topLevel} childrenOf={tree.childrenOf} />
        </Card>
      )}
      <AddStorageDialog open={isAdding} onOpenChange={setIsAdding} parentId={null} />
    </>
  );
}
