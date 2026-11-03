import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useState } from "react";

import { adminApi } from "@/api/admin";
import type { Person } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Loading, PageHeader } from "@/components/ui/page";
import { useSession } from "@/features/auth/session";

import { GrantsPanel } from "./grants-panel";
import { InvitationLink } from "./invitation-link";
import { InviteDialog } from "./invite-dialog";
import { usePeople } from "./use-admin-data";

export function PeoplePage() {
  const people = usePeople();
  const [isInviting, setIsInviting] = useState(false);
  const [rolesFor, setRolesFor] = useState<Person | null>(null);

  return (
    <>
      <PageHeader title="People" actions={<Button variant="primary" onClick={() => setIsInviting(true)}><UserPlus aria-hidden className="h-4 w-4" /> Invite</Button>} />
      {people.isPending && <Loading />}
      <ErrorMessage error={people.error} />
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {people.data?.map((person) => <PersonRow key={person.id} person={person} onShowRoles={() => setRolesFor(person)} />)}
      </ul>
      <InviteDialog open={isInviting} onOpenChange={setIsInviting} />
      {rolesFor && (
        <Dialog open onOpenChange={(open) => !open && setRolesFor(null)} title={`Roles for ${rolesFor.display_name}`}>
          <GrantsPanel principal={{ user: rolesFor.id }} />
        </Dialog>
      )}
    </>
  );
}

function PersonRow({ person, onShowRoles }: { person: Person; onShowRoles: () => void }) {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const [invitationPath, setInvitationPath] = useState<string | null>(null);
  const act = useMutation({
    mutationFn: (action: Parameters<typeof adminApi.personAction>[1]) => adminApi.personAction(person.id, action),
    onSuccess: (answer) => { if (answer.invitation_path) setInvitationPath(answer.invitation_path); void queryClient.invalidateQueries({ queryKey: ["people"] }); },
  });
  const confirmThen = (question: string, action: Parameters<typeof adminApi.personAction>[1]) => { if (window.confirm(question)) act.mutate(action); };
  const isMe = person.id === session?.user?.id;

  return (
    <li className="flex flex-wrap items-center gap-3 p-3">
      <div className="min-w-48 flex-1">
        <p className="font-semibold">{person.display_name} {isMe && <span className="font-normal text-muted-foreground">(you)</span>}</p>
        <p className="text-small text-muted-foreground">{person.email}</p>
      </div>
      <div className="flex flex-wrap gap-1">
        {!person.is_active && <Badge tone="danger">Deactivated</Badge>}
        {!person.has_accepted_invitation && <Badge tone="warn">Invited, not joined yet</Badge>}
        {person.has_two_factor ? <Badge tone="ok">Authenticator app ✓</Badge> : <Badge>No authenticator app</Badge>}
      </div>
      <div className="flex flex-wrap gap-1">
        <Button size="small" variant="secondary" onClick={onShowRoles}>Roles</Button>
        {!person.has_accepted_invitation && <Button size="small" variant="secondary" onClick={() => act.mutate("new-invitation-link")}>New invitation link</Button>}
        {person.has_two_factor && !isMe && <Button size="small" variant="ghost" onClick={() => confirmThen(`Reset ${person.display_name}'s authenticator app? They'll set up a new one at their next sign-in.`, "reset-two-factor")}>Reset app</Button>}
        {!isMe && person.is_active && <Button size="small" variant="ghost" onClick={() => confirmThen(`Deactivate ${person.display_name}? They'll be signed out at once. Their items stay.`, "deactivate")}>Deactivate</Button>}
        {!person.is_active && <Button size="small" variant="ghost" onClick={() => act.mutate("reactivate")}>Reactivate</Button>}
      </div>
      <div className="w-full"><ErrorMessage error={act.error} /></div>
      {invitationPath && (
        <Dialog open onOpenChange={() => setInvitationPath(null)} title="New invitation link">
          <InvitationLink path={invitationPath} personName={person.display_name} />
        </Dialog>
      )}
    </li>
  );
}
