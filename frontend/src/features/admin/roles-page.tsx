import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { adminApi } from "@/api/admin";
import type { Role } from "@/api/types";
import { ErrorMessage } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Loading, PageHeader } from "@/components/ui/page";

import { useRoles } from "./use-admin-data";

const AREA_NAMES: Record<string, string> = { items: "Items", storage: "Storage", labels: "Labels", data: "Data", people: "People", admin: "Admin" };

/** Roles are named sets of permissions. Built-in ones can be copied and changed. */
export function RolesPage() {
  const roles = useRoles();
  const [editing, setEditing] = useState<{ role: Role | null; copyFrom?: Role } | null>(null);
  if (roles.isPending) return <Loading />;

  return (
    <>
      <PageHeader title="Roles" subtitle="Give roles to people or groups on the People and Groups pages." actions={<Button onClick={() => setEditing({ role: null })}>New role</Button>} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <ul className="flex flex-col gap-2">
          {roles.data?.map((role) => (
            <li key={role.id}>
              <Card className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{role.name} {role.built_in_key && <Badge>Built in</Badge>}</p>
                  <p className="text-small text-muted-foreground">{role.description}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="small" variant="secondary" onClick={() => setEditing({ role: null, copyFrom: role })}>Copy</Button>
                  {!["owner", "admin"].includes(role.built_in_key) && <Button size="small" variant="secondary" onClick={() => setEditing({ role })}>Edit</Button>}
                </div>
              </Card>
            </li>
          ))}
        </ul>
        {editing && <RoleForm key={`${editing.role?.id}-${editing.copyFrom?.id}`} role={editing.role} copyFrom={editing.copyFrom} onDone={() => setEditing(null)} />}
      </div>
    </>
  );
}

function RoleForm({ role, copyFrom, onDone }: { role: Role | null; copyFrom?: Role; onDone: () => void }) {
  const queryClient = useQueryClient();
  const permissions = useQuery({ queryKey: ["permissions"], queryFn: adminApi.permissions });
  const startingPoint = role ?? copyFrom;
  const [name, setName] = useState(role?.name ?? (copyFrom ? `${copyFrom.name} (custom)` : ""));
  const [description, setDescription] = useState(startingPoint?.description ?? "");
  const [chosenCodes, setChosenCodes] = useState<string[]>(startingPoint?.permission_codes ?? []);
  const save = useMutation({
    mutationFn: () => (role ? adminApi.updateRole(role.id, { name, description, permissions: chosenCodes }) : adminApi.createRole({ name, description, permissions: chosenCodes })),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["roles"] }); onDone(); },
  });
  const toggle = (code: string) => setChosenCodes(chosenCodes.includes(code) ? chosenCodes.filter((chosen) => chosen !== code) : [...chosenCodes, code]);
  const areas = [...new Set(permissions.data?.map((permission) => permission.code.split(".")[0] ?? ""))];
  const submit = (event: FormEvent) => { event.preventDefault(); save.mutate(); };

  return (
    <Card draft>
      <CardTitle>{role ? `Edit ${role.name}` : "New role"}</CardTitle>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Name"><Input required value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Description" optional><Input value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
        {areas.map((area) => (
          <fieldset key={area} className="flex flex-col gap-1">
            <legend className="mb-1 text-small font-semibold">{AREA_NAMES[area] ?? area}</legend>
            {permissions.data?.filter((permission) => permission.code.startsWith(`${area}.`)).map((permission) => (
              <label key={permission.code} className="flex items-center gap-2 text-small">
                <input type="checkbox" className="h-4 w-4" checked={chosenCodes.includes(permission.code)} onChange={() => toggle(permission.code)} />
                {permission.description}
              </label>
            ))}
          </fieldset>
        ))}
        <ErrorMessage error={save.error} />
        <div className="flex gap-2">
          <Button variant="primary" type="submit" disabled={save.isPending}>Save role</Button>
          <Button variant="ghost" onClick={onDone}>Cancel</Button>
        </div>
      </form>
    </Card>
  );
}
