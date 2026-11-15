import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { adminApi } from "@/api/admin";
import type { ApiError } from "@/api/http";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";

import { InvitationLink } from "./invitation-link";
import { useGroups, useRoles } from "./use-admin-data";

/** Creates the account and gives you a one-time link to send them. No email server needed. */
export function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient();
  const roles = useRoles();
  const groups = useGroups();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [roleId, setRoleId] = useState("");
  const [groupIds, setGroupIds] = useState<number[]>([]);
  const invite = useMutation({
    mutationFn: () => adminApi.invite({ email, display_name: displayName, role: roleId ? Number(roleId) : null, group_ids: groupIds }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["people"] }),
  });
  const fieldErrors = (invite.error as ApiError | null)?.fields ?? {};
  const submit = (event: FormEvent) => { event.preventDefault(); invite.mutate(); };
  const close = (isOpen: boolean) => { if (!isOpen) { invite.reset(); setEmail(""); setDisplayName(""); } onOpenChange(isOpen); };

  return (
    <Dialog open={open} onOpenChange={close} title="Invite someone">
      {invite.data ? (
        <InvitationLink path={invite.data.invitation_path} personName={invite.data.person.display_name} />
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Name" error={fieldErrors.display_name}><Input required value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></Field>
          <Field label="Email" error={fieldErrors.email}><Input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
          <Field label="Role for the whole lab" optional hint="You can also give roles for single freezers or boxes later.">
            <Select value={roleId} onChange={(event) => setRoleId(event.target.value)}>
              <option value="">No role yet</option>
              {roles.data?.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </Select>
          </Field>
          {groups.data && groups.data.length > 0 && (
            <fieldset className="flex flex-col gap-1">
              <legend className="mb-1 text-small font-semibold">Groups <span className="font-normal text-muted-foreground">(optional)</span></legend>
              {groups.data.map((group) => (
                <label key={group.id} className="flex items-center gap-2 text-small">
                  <input type="checkbox" className="h-4 w-4" checked={groupIds.includes(group.id)} onChange={() => setGroupIds(groupIds.includes(group.id) ? groupIds.filter((id) => id !== group.id) : [...groupIds, group.id])} />
                  {group.name}
                </label>
              ))}
            </fieldset>
          )}
          <ErrorMessage error={invite.error} />
          <Button variant="primary" type="submit" disabled={invite.isPending}>Create invitation</Button>
        </form>
      )}
    </Dialog>
  );
}
