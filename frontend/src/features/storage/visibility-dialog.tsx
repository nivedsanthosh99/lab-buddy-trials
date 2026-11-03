import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { adminApi } from "@/api/admin";
import { storageApi } from "@/api/storage";
import type { StorageNode, Visibility } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

import { STORAGE_TREE_KEY } from "./use-storage-tree";

const VISIBILITY_CHOICES: { value: Visibility; label: string; explanation: string }[] = [
  { value: "organization", label: "Everyone in the lab", explanation: "Anyone signed in with access to this storage." },
  { value: "groups", label: "Only chosen groups", explanation: "Others see “Private box (N items)” and nothing else." },
  { value: "private", label: "Only the owner", explanation: "Admins can still open it in an emergency; that is logged." },
];

export function VisibilityDialog({ node, open, onOpenChange }: { node: StorageNode; open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const groups = useQuery({ queryKey: ["groups"], queryFn: adminApi.groups, enabled: open });
  const [visibility, setVisibility] = useState<Visibility>(node.visibility ?? "organization");
  const [groupIds, setGroupIds] = useState<number[]>(node.visible_group_ids ?? []);
  const save = useMutation({
    mutationFn: () => storageApi.setVisibility(node.id, visibility, visibility === "groups" ? groupIds : []),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: STORAGE_TREE_KEY });
      await queryClient.invalidateQueries({ queryKey: ["storage-contents", node.id] });
      onOpenChange(false);
    },
  });
  const toggleGroup = (groupId: number) => setGroupIds(groupIds.includes(groupId) ? groupIds.filter((id) => id !== groupId) : [...groupIds, groupId]);
  const submit = (event: FormEvent) => { event.preventDefault(); save.mutate(); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Who can see “${node.name}”?`} description="Everything inside follows this setting.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">Visibility</legend>
          {VISIBILITY_CHOICES.map((choice) => (
            <label key={choice.value} className="flex cursor-pointer gap-3 rounded-md border border-border p-3">
              <input type="radio" name="visibility" className="mt-1 h-4 w-4" checked={visibility === choice.value} onChange={() => setVisibility(choice.value)} />
              <span><span className="font-semibold">{choice.label}</span><br /><span className="text-small text-muted-foreground">{choice.explanation}</span></span>
            </label>
          ))}
        </fieldset>
        {visibility === "groups" && (
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-small font-semibold">Groups</legend>
            {groups.data?.map((group) => (
              <label key={group.id} className="flex items-center gap-2 text-small">
                <input type="checkbox" className="h-4 w-4" checked={groupIds.includes(group.id)} onChange={() => toggleGroup(group.id)} /> {group.name}
              </label>
            ))}
          </fieldset>
        )}
        <ErrorMessage error={save.error} />
        <Button variant="primary" type="submit" disabled={save.isPending || (visibility === "groups" && groupIds.length === 0)}>Save</Button>
      </form>
    </Dialog>
  );
}
