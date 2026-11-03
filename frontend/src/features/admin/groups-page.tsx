import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";

import { adminApi } from "@/api/admin";
import type { Group } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, Loading, PageHeader } from "@/components/ui/page";

import { GrantsPanel } from "./grants-panel";
import { useGroups, usePeople } from "./use-admin-data";

/** Groups can hold subgroups, two levels deep (e.g. Lab › Project › Team). */
export function GroupsPage() {
  const groups = useGroups();
  const [openGroup, setOpenGroup] = useState<Group | null>(null);
  const topGroups = groups.data?.filter((group) => group.parent === null) ?? [];
  const subgroupsOf = (groupId: number) => groups.data?.filter((group) => group.parent === groupId) ?? [];

  const renderGroup = (group: Group, depth: number): ReactNode => (
    <li key={group.id} style={{ marginLeft: `${depth * 1.25}rem` }}>
      <button type="button" className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left hover:bg-muted" onClick={() => setOpenGroup(group)}>
        <span className="font-semibold">{group.name}</span>
        <span className="text-small text-muted-foreground">{group.member_count} members</span>
      </button>
      <ul>{subgroupsOf(group.id).map((subgroup) => renderGroup(subgroup, depth + 1))}</ul>
    </li>
  );

  return (
    <>
      <PageHeader title="Groups" subtitle="A role given to a group also applies to everyone in its subgroups." />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card>
          {groups.isPending && <Loading />}
          {groups.data?.length === 0 && <EmptyState title="No groups yet" description="Groups let you give a whole team access at once. Create one on the right." />}
          <ul>{topGroups.map((group) => renderGroup(group, 0))}</ul>
        </Card>
        <NewGroupForm groups={groups.data ?? []} />
      </div>
      {openGroup && <GroupDialog group={openGroup} onClose={() => setOpenGroup(null)} />}
    </>
  );
}

function NewGroupForm({ groups }: { groups: Group[] }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const create = useMutation({
    mutationFn: () => adminApi.createGroup({ name, parent: parentId ? Number(parentId) : null }),
    onSuccess: () => { setName(""); void queryClient.invalidateQueries({ queryKey: ["groups"] }); },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); create.mutate(); };
  return (
    <Card draft>
      <CardTitle>New group</CardTitle>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Name"><Input required value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Inside" optional>
          <Select value={parentId} onChange={(event) => setParentId(event.target.value)}>
            <option value="">Top level</option>
            {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
          </Select>
        </Field>
        <ErrorMessage error={create.error} />
        <Button variant="primary" type="submit" disabled={create.isPending}>Create group</Button>
      </form>
    </Card>
  );
}

function GroupDialog({ group, onClose }: { group: Group; onClose: () => void }) {
  const queryClient = useQueryClient();
  const people = usePeople();
  const membersKey = ["group-members", group.id];
  const members = useQuery({ queryKey: membersKey, queryFn: () => adminApi.members(group.id) });
  const [personId, setPersonId] = useState("");
  const refresh = () => { void queryClient.invalidateQueries({ queryKey: membersKey }); void queryClient.invalidateQueries({ queryKey: ["groups"] }); };
  const addMember = useMutation({ mutationFn: () => adminApi.addMember(group.id, Number(personId)), onSuccess: () => { setPersonId(""); refresh(); } });
  const removeMember = useMutation({ mutationFn: (membershipId: number) => adminApi.removeMember(group.id, membershipId), onSuccess: refresh });
  const deleteGroup = useMutation({ mutationFn: () => adminApi.deleteGroup(group.id), onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["groups"] }); onClose(); } });
  const memberIds = new Set(members.data?.map((membership) => membership.user));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={group.name}>
      <div className="flex flex-col gap-5">
        <section>
          <h3 className="mb-2 font-bold">Members</h3>
          <ul className="mb-3 flex flex-col gap-1">
            {members.data?.map((membership) => (
              <li key={membership.id} className="flex items-center justify-between text-small">
                {membership.user_name}
                <Button size="small" variant="ghost" onClick={() => removeMember.mutate(membership.id)}>Remove</Button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Select aria-label="Person to add" value={personId} onChange={(event) => setPersonId(event.target.value)}>
              <option value="">Add someone…</option>
              {people.data?.filter((person) => !memberIds.has(person.id)).map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
            </Select>
            <Button disabled={!personId} onClick={() => addMember.mutate()}>Add</Button>
          </div>
          <ErrorMessage error={addMember.error ?? removeMember.error} />
        </section>
        <section>
          <h3 className="mb-2 font-bold">Roles for this group</h3>
          <GrantsPanel principal={{ group: group.id }} />
        </section>
        <ErrorMessage error={deleteGroup.error} />
        <Button variant="danger" onClick={() => window.confirm(`Delete “${group.name}” and its subgroups?`) && deleteGroup.mutate()}>Delete group</Button>
      </div>
    </Dialog>
  );
}
