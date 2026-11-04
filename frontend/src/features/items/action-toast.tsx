import type { ItemAction } from "@/api/items";
import { useToast } from "@/components/feedback/toasts";

const OUTCOMES: Partial<Record<ItemAction, string>> = {
  "take-out": "Taken out",
  "put-back": "Put back",
  "used-up": "Marked as used up",
  "use-some": "Used some",
  dispose: "Disposed",
  trash: "Moved to the trash",
  restore: "Restored",
  "bring-back": "Brought back into storage",
  move: "Moved",
  "change-owner": "Owner changed",
  undo: "Undone",
};

/** "Taken out · pUC19 · Undo": names the consequence of anything that changes stock or location. */
export function useActionToast() {
  const showToast = useToast();
  return (action: ItemAction, itemName: string, undo: () => void) =>
    showToast({
      title: OUTCOMES[action] ?? "Done",
      message: itemName,
      tone: action === "dispose" || action === "trash" ? "warning" : "success",
      undo: action === "undo" ? undefined : undo,
    });
}
