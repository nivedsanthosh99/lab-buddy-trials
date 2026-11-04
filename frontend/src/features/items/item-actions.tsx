import { useMutation } from "@tanstack/react-query";
import { ArchiveRestore, ArrowRightLeft, CornerUpLeft, LogIn, LogOut, PackageX, Split, Trash2, Undo2, UserRound } from "lucide-react";
import { useState } from "react";

import { itemsApi, type ItemAction } from "@/api/items";
import type { ItemDetail } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/features/auth/session";

import { AliquotDialog } from "./aliquot-dialog";
import { ChangeOwnerDialog } from "./change-owner-dialog";
import { MoveDialog } from "./move-dialog";
import { useActionToast } from "./action-toast";
import { useItemUpdated } from "./use-item";

/** The big buttons on an item. Each one is a single tap. */
export function ItemActions({ item, canEdit }: { item: ItemDetail; canEdit: boolean }) {
  const permissions = usePermissions();
  const onItemUpdated = useItemUpdated();
  const showActionToast = useActionToast();
  const [openDialog, setOpenDialog] = useState<"move" | "aliquot" | "owner" | null>(null);
  const action = useMutation({
    mutationFn: ({ name, details }: { name: ItemAction; details?: Record<string, unknown> }) => itemsApi.act(item.id, name, details),
    onSuccess: (updatedItem, { name }) => {
      onItemUpdated(updatedItem);
      showActionToast(name, updatedItem.name, () => action.mutate({ name: "undo" }));
    },
  });
  const run = (name: ItemAction, details?: Record<string, unknown>) => action.mutate({ name, details });
  const askReasonThen = (name: ItemAction, question: string) => {
    const reason = window.prompt(question, "");
    if (reason !== null) run(name, { reason });
  };

  const isInStorage = item.status === "in_storage";
  const isTakenOut = item.status === "taken_out";
  const isGone = item.status === "used_up" || item.status === "disposed";
  const can = permissions.hasAnywhere;

  if (item.deleted_at) {
    return (
      <div className="flex flex-col gap-2">
        {can("items.restore") && <Button variant="primary" size="large" onClick={() => run("restore")}><ArchiveRestore aria-hidden className="h-5 w-5" /> Restore from trash</Button>}
        <ErrorMessage error={action.error} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 [&_button]:!px-3">
        {isInStorage && can("items.use") && <Button variant="primary" size="large" onClick={() => run("take-out")}><LogOut aria-hidden className="h-5 w-5" /> Take out</Button>}
        {isTakenOut && can("items.use") && <Button variant="primary" size="large" onClick={() => run("put-back")}><LogIn aria-hidden className="h-5 w-5" /> Put back</Button>}
        {!isGone && can("items.move") && <Button size="large" variant="secondary" onClick={() => setOpenDialog("move")}><ArrowRightLeft aria-hidden className="h-5 w-5" /> Move</Button>}
        {!isGone && can("items.use") && <Button size="large" variant="secondary" onClick={() => run("used-up")}><PackageX aria-hidden className="h-5 w-5" /> Used up</Button>}
        {!isGone && can("items.add") && <Button size="large" variant="secondary" onClick={() => setOpenDialog("aliquot")}><Split aria-hidden className="h-5 w-5" /> Aliquot</Button>}
        {isGone && can("items.restore") && <Button size="large" variant="secondary" onClick={() => run("bring-back")}><CornerUpLeft aria-hidden className="h-5 w-5" /> Bring back</Button>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" size="small" onClick={() => run("undo")}><Undo2 aria-hidden className="h-4 w-4" /> Undo my last change</Button>
        {!isGone && can("items.dispose") && <Button variant="danger" size="small" onClick={() => askReasonThen("dispose", "Dispose of this item? You can undo straight afterwards. Reason (optional):")}>Dispose</Button>}
        {canEdit && <Button variant="ghost" size="small" onClick={() => setOpenDialog("owner")}><UserRound aria-hidden className="h-4 w-4" /> Change owner</Button>}
        {can("items.dispose") && <Button variant="ghost" size="small" onClick={() => askReasonThen("trash", "Move to the trash? You can restore it for 30 days. Reason (optional):")}><Trash2 aria-hidden className="h-4 w-4" /> Trash</Button>}
      </div>
      <ErrorMessage error={action.error} />
      <MoveDialog item={item} open={openDialog === "move"} onOpenChange={(open) => setOpenDialog(open ? "move" : null)} />
      {openDialog === "owner" && <ChangeOwnerDialog item={item} open onOpenChange={(open) => setOpenDialog(open ? "owner" : null)} />}
      <AliquotDialog item={item} open={openDialog === "aliquot"} onOpenChange={(open) => setOpenDialog(open ? "aliquot" : null)} />
    </div>
  );
}
