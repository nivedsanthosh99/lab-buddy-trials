import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { adminApi } from "@/api/admin";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/input";
import { useItemTypes } from "@/features/items/use-item-types";
import { pathName, useStorageTree } from "@/features/storage/use-storage-tree";

import { useGroups, useRoles } from "./use-admin-data";

type Principal = { user?: number; group?: number };
type ScopeType = "lab" | "storage_node" | "group_storage" | "item_type";

/** The roles a person or group has, and where. "A role, given to someone, on a scope." */
export function GrantsPanel({ principal }: { principal: Principal }) {
  const queryClient = useQueryClient();
  const grantsKey = ["grants", principal];
  const grants = useQuery({ queryKey: grantsKey, queryFn: () => adminApi.grants(principal) });
  const remove = useMutation({ mutationFn: adminApi.deleteGrant, onSuccess: () => queryClient.invalidateQueries({ queryKey: grantsKey }) });

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {grants.data?.length === 0 && <li className="text-small text-muted-foreground">No roles yet.</li>}
        {grants.data?.map((grant) => (
          <li key={grant.id} className="flex items-center justify-between gap-2 rounded-md border border-border p-2 text-small">
            <span><strong>{grant.role_name}</strong> on {grant.scope_name}</span>
            <Button size="small" variant="ghost" onClick={() => remove.mutate(grant.id)}>Remove</Button>
          </li>
        ))}
      </ul>
      <ErrorMessage error={remove.error} />
      <AddGrantForm principal={principal} onAdded={() => queryClient.invalidateQueries({ queryKey: grantsKey })} />
    </div>
  );
}

function AddGrantForm({ principal, onAdded }: { principal: Principal; onAdded: () => void }) {
  const roles = useRoles();
  const groups = useGroups();
  const itemTypes = useItemTypes();
  const tree = useStorageTree();
  const [roleId, setRoleId] = useState("");
  const [scopeType, setScopeType] = useState<ScopeType>("lab");
  const [scopeId, setScopeId] = useState("");
  const add = useMutation({
    mutationFn: () =>
      adminApi.createGrant({
        ...principal, role: Number(roleId), scope_type: scopeType,
        scope_storage_node: scopeType === "storage_node" ? Number(scopeId) : null,
        scope_group: scopeType === "group_storage" ? Number(scopeId) : null,
        scope_item_type: scopeType === "item_type" ? Number(scopeId) : null,
      }),
    onSuccess: () => { setRoleId(""); onAdded(); },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); add.mutate(); };
  const scopeChoices =
    scopeType === "storage_node" ? tree.nodes.filter((node) => node.access === "full").map((node) => ({ id: node.id, name: pathName(tree.nodes, node) }))
    : scopeType === "group_storage" ? (groups.data ?? []).map((group) => ({ id: group.id, name: group.name }))
    : scopeType === "item_type" ? (itemTypes.data ?? []).map((itemType) => ({ id: itemType.id, name: itemType.name }))
    : [];

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-md border border-dashed border-input p-3">
      <p className="text-small font-semibold">Give a role</p>
      <Field label="Role">
        <Select required value={roleId} onChange={(event) => setRoleId(event.target.value)}>
          <option value="">Choose…</option>
          {roles.data?.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
        </Select>
      </Field>
      <Field label="Where">
        <Select value={scopeType} onChange={(event) => { setScopeType(event.target.value as ScopeType); setScopeId(""); }}>
          <option value="lab">The whole lab</option>
          <option value="storage_node">One freezer, rack or box (and everything inside)</option>
          <option value="group_storage">Everything a group owns</option>
          <option value="item_type">One type of item (e.g. Chemicals)</option>
        </Select>
      </Field>
      {scopeType !== "lab" && (
        <Field label="Which">
          <Select required value={scopeId} onChange={(event) => setScopeId(event.target.value)}>
            <option value="">Choose…</option>
            {scopeChoices.map((choice) => <option key={choice.id} value={choice.id}>{choice.name}</option>)}
          </Select>
        </Field>
      )}
      <ErrorMessage error={add.error} />
      <Button variant="primary" type="submit" disabled={add.isPending || !roleId}>Give role</Button>
    </form>
  );
}
