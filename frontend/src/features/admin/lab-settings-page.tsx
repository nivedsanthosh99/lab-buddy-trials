import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";

import { adminApi } from "@/api/admin";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Loading, PageHeader } from "@/components/ui/page";

import { ItemTypesCard } from "./item-types-card";

export function LabSettingsPage() {
  return (
    <>
      <PageHeader title="Lab settings" />
      <div className="grid gap-6 lg:grid-cols-2">
        <GeneralSettingsCard />
        <ItemTypesCard />
      </div>
    </>
  );
}

function GeneralSettingsCard() {
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: ["lab-settings"], queryFn: adminApi.labSettings });
  const [name, setName] = useState("");
  const [requireTwoFactor, setRequireTwoFactor] = useState(true);
  const [expiryWarningDays, setExpiryWarningDays] = useState(30);
  useEffect(() => {
    if (!settings.data) return;
    setName(settings.data.name);
    setRequireTwoFactor(settings.data.require_two_factor);
    setExpiryWarningDays(settings.data.expiry_warning_days);
  }, [settings.data]);
  const save = useMutation({
    mutationFn: () => adminApi.updateLabSettings({ name, require_two_factor: requireTwoFactor, expiry_warning_days: expiryWarningDays }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const submit = (event: FormEvent) => { event.preventDefault(); save.mutate(); };
  if (settings.isPending) return <Loading />;

  return (
    <Card>
      <CardTitle>General</CardTitle>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Lab name"><Input required value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Warn about expiry this many days ahead"><Input type="number" min={1} max={365} value={expiryWarningDays} onChange={(event) => setExpiryWarningDays(Number(event.target.value))} /></Field>
        <label className="flex items-start gap-2 text-small">
          <input type="checkbox" className="mt-0.5 h-4 w-4" checked={requireTwoFactor} onChange={(event) => setRequireTwoFactor(event.target.checked)} />
          <span><strong>Everyone must use an authenticator app.</strong> Strongly recommended. People without one are asked to set it up at their next request.</span>
        </label>
        {!requireTwoFactor && <Alert tone="error">Without an authenticator app, a stolen password is enough to get in.</Alert>}
        {save.isSuccess && <Alert tone="success">Saved.</Alert>}
        <ErrorMessage error={save.error} />
        <Button variant="primary" type="submit" disabled={save.isPending}>Save</Button>
      </form>
    </Card>
  );
}
