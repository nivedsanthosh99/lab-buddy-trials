import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { itemsApi } from "@/api/items";
import { ErrorMessage } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";

const SHAREABLE_FIELDS = [
  { key: "name", label: "Name" },
  { key: "item_type", label: "Type" },
  { key: "concentration", label: "Concentration" },
  { key: "expiry_date", label: "Expiry date" },
  { key: "lot", label: "Lot number" },
  { key: "notes", label: "Notes" },
];

/** Opt-in, read-only links that work without signing in. Off unless created here. */
export function PublicLinksCard({ itemId }: { itemId: number }) {
  const queryClient = useQueryClient();
  const linksKey = ["public-links", itemId];
  const links = useQuery({ queryKey: linksKey, queryFn: () => itemsApi.publicLinks(itemId) });
  const [shownFields, setShownFields] = useState<string[]>(["name"]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: linksKey });
  const create = useMutation({ mutationFn: () => itemsApi.createPublicLink(itemId, shownFields), onSuccess: refresh });
  const revoke = useMutation({ mutationFn: (linkId: number) => itemsApi.revokePublicLink(itemId, linkId), onSuccess: refresh });
  const toggle = (fieldKey: string) => setShownFields(shownFields.includes(fieldKey) ? shownFields.filter((key) => key !== fieldKey) : [...shownFields, fieldKey]);

  return (
    <Card>
      <CardTitle>Public link</CardTitle>
      <p className="text-small text-muted-foreground">Anyone with the link can see only the fields you tick. You can turn it off at any time.</p>
      {links.data && links.data.length > 0 && (
      <ul className="flex flex-col gap-2">
        {links.data?.map((link) => (
          <li key={link.id} className="flex flex-wrap items-center gap-2 text-small">
            <Badge tone={link.is_active ? "ok" : "neutral"}>{link.is_active ? "On" : "Off"}</Badge>
            <code className="break-all">{`${window.location.origin}/public/${link.token}`}</code>
            {link.is_active && <Button size="small" variant="secondary" onClick={() => revoke.mutate(link.id)}>Turn off</Button>}
          </li>
        ))}
      </ul>
      )}
      <fieldset className="flex flex-wrap gap-3">
        <legend className="mb-1 text-small font-semibold">Show</legend>
        {SHAREABLE_FIELDS.map((field) => (
          <label key={field.key} className="flex items-center gap-1 text-small">
            <input type="checkbox" className="h-4 w-4" checked={shownFields.includes(field.key)} onChange={() => toggle(field.key)} /> {field.label}
          </label>
        ))}
      </fieldset>
      <ErrorMessage error={create.error ?? revoke.error} />
      <Button size="small" variant="secondary" disabled={shownFields.length === 0 || create.isPending} onClick={() => create.mutate()}>Create public link</Button>
    </Card>
  );
}
