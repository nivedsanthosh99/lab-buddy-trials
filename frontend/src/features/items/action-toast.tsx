import { Toast } from "@labfetch/ui";

import type { ItemAction } from "@/api/items";

const OUTCOMES: Partial<Record<ItemAction, string>> = {
  "take-out": "Taken out",
  "put-back": "Put back",
  "used-up": "Marked as used up",
  dispose: "Disposed",
  trash: "Moved to the trash",
  restore: "Restored",
  "bring-back": "Brought back into storage",
  move: "Moved",
  undo: "Undone",
};

/** "Taken out · Undo": shown after anything that changes stock or location. */
export function ActionToast({ action, itemName, onUndo }: { action: ItemAction; itemName: string; onUndo: () => void }) {
  const canUndo = action !== "undo";
  return (
    <Toast
      tone={action === "dispose" || action === "trash" ? "warning" : "success"}
      title={OUTCOMES[action] ?? "Done"}
      message={itemName}
      actionLabel={canUndo ? "Undo" : undefined}
      onAction={canUndo ? onUndo : undefined}
    />
  );
}
