import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { labelsApi, type LabelQueue, type QueueAddition } from "@/api/labels";
import { useToast } from "@/components/feedback/toasts";
import { usePermissions } from "@/features/auth/session";

export const LABEL_QUEUE_KEY = ["label-queue"];

/** This person's label queue. Only loaded for people who may print labels. */
export function useLabelQueue() {
  const canPrint = usePermissions().hasAnywhere("labels.print");
  return useQuery({ queryKey: LABEL_QUEUE_KEY, queryFn: labelsApi.queue, enabled: canPrint });
}

/**
 * Adds to the queue, with a toast that names what happened and offers Undo.
 * `quiet` skips the toast, for forms that queue every new item as it's saved.
 */
export function useAddToLabelQueue({ quiet = false }: { quiet?: boolean } = {}) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  return useMutation({
    mutationFn: (addition: QueueAddition) => labelsApi.addToQueue(addition),
    onSuccess: (queue: LabelQueue) => {
      queryClient.setQueryData(LABEL_QUEUE_KEY, queue);
      if (quiet) return;
      const added = queue.added_entry_ids.length;
      if (added === 0) {
        showToast({ title: "Already in the label queue", message: `${queue.count} waiting to print`, tone: "info" });
        return;
      }
      showToast({
        title: `Added ${added} ${added === 1 ? "label" : "labels"} to the queue`,
        message: `${queue.count} waiting to print`,
        tone: "success",
        undo: () => {
          void labelsApi.removeFromQueue(queue.added_entry_ids).then((updated) => queryClient.setQueryData(LABEL_QUEUE_KEY, updated));
        },
      });
    },
  });
}

const QUEUE_NEW_ITEMS_KEY = "labfetch.queue-new-items";

/** The "add new items to the label queue" choice, remembered on this device. On unless turned off. */
export function useQueueNewItemsChoice() {
  const [isOn, setIsOnState] = useState(() => {
    try {
      return window.localStorage.getItem(QUEUE_NEW_ITEMS_KEY) !== "off";
    } catch {
      return true;
    }
  });
  const setIsOn = (next: boolean) => {
    setIsOnState(next);
    try {
      window.localStorage.setItem(QUEUE_NEW_ITEMS_KEY, next ? "on" : "off");
    } catch {
      // Not remembered; the choice lasts until reload.
    }
  };
  return [isOn, setIsOn] as const;
}

/**
 * For forms that create items: the remembered checkbox choice, and a function
 * to call with the new items' IDs. It queues them only when the box is ticked.
 */
export function useQueueNewItems({ quiet = false }: { quiet?: boolean } = {}) {
  const canPrint = usePermissions().hasAnywhere("labels.print");
  const [isOn, setIsOn] = useQueueNewItemsChoice();
  const add = useAddToLabelQueue({ quiet });
  const queueNewItems = (itemIds: number[]) => {
    if (canPrint && isOn && itemIds.length) add.mutate({ item_ids: itemIds });
  };
  return { isOn, setIsOn, queueNewItems };
}
