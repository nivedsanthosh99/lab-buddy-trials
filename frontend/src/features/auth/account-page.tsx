import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { authApi } from "@/api/auth";
import type { ApiError } from "@/api/http";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page";

import { readAppearance, saveAppearance, type Appearance } from "@/lib/appearance";

import { EnrollTwoFactor } from "./enroll-two-factor";
import { RecoveryCodes } from "./recovery-codes";
import { useRefreshSession, useSession } from "./session";

export function AccountPage() {
  const { data: session } = useSession();
  return (
    <>
      <PageHeader title="Your account" subtitle={session?.user?.email} />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChangePasswordCard />
        {session?.user?.has_two_factor ? <NewRecoveryCodesCard /> : <SetUpTwoFactorCard />}
        <AppearanceCard />
      </div>
    </>
  );
}

function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const change = useMutation({
    mutationFn: () => authApi.changePassword(currentPassword, newPassword),
    onSuccess: () => { setCurrentPassword(""); setNewPassword(""); },
  });
  const fieldErrors = (change.error as ApiError | null)?.fields ?? {};
  const submit = (event: FormEvent) => { event.preventDefault(); change.mutate(); };

  return (
    <Card>
      <CardTitle>Change password</CardTitle>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Current password" error={fieldErrors.current_password}>
          <Input type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
        </Field>
        <Field label="New password" hint="At least 12 characters." error={fieldErrors.new_password}>
          <Input type="password" autoComplete="new-password" required minLength={12} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
        </Field>
        {change.isSuccess && <Alert tone="success">Password changed. You've been signed out everywhere else.</Alert>}
        <ErrorMessage error={change.error && !Object.keys(fieldErrors).length ? change.error : null} />
        <Button type="submit" disabled={change.isPending}>Change password</Button>
      </form>
    </Card>
  );
}

function NewRecoveryCodesCard() {
  const [password, setPassword] = useState("");
  const create = useMutation({ mutationFn: () => authApi.newRecoveryCodes(password) });
  if (create.data) {
    return (
      <Card>
        <CardTitle>New recovery codes</CardTitle>
        <RecoveryCodes codes={create.data.recovery_codes} onDone={() => create.reset()} />
      </Card>
    );
  }
  const submit = (event: FormEvent) => { event.preventDefault(); create.mutate(); };
  return (
    <Card>
      <CardTitle>Recovery codes</CardTitle>
      <p className="mb-3 text-small text-muted-foreground">Used some codes, or lost them? Make a new set. The old ones stop working.</p>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Your password">
          <Input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        </Field>
        <ErrorMessage error={create.error} />
        <Button type="submit" variant="secondary" disabled={create.isPending}>Make new recovery codes</Button>
      </form>
    </Card>
  );
}

function SetUpTwoFactorCard() {
  const refreshSession = useRefreshSession();
  const [isSettingUp, setIsSettingUp] = useState(false);
  return (
    <Card>
      <CardTitle>Authenticator app</CardTitle>
      {isSettingUp ? (
        <EnrollTwoFactor onDone={refreshSession} />
      ) : (
        <>
          <p className="mb-3 text-small text-muted-foreground">Add a second step to signing in, so a stolen password isn't enough.</p>
          <Button variant="primary" onClick={() => setIsSettingUp(true)}>Set up an authenticator app</Button>
        </>
      )}
    </Card>
  );
}

function AppearanceCard() {
  const [appearance, setAppearance] = useState<Appearance>(readAppearance);
  const choose = (change: Partial<Appearance>) => {
    const next = { ...appearance, ...change };
    setAppearance(next);
    saveAppearance(next);
  };
  const option = (name: string, value: string, label: string, checked: boolean, onChange: () => void) => (
    <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border px-3">
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="h-5 w-5 accent-[var(--lf-primary)]" /> {label}
    </label>
  );
  return (
    <Card>
      <CardTitle>Display</CardTitle>
      <p className="text-small text-muted-foreground">Saved in this browser only.</p>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-small font-bold">Theme</legend>
        {option("theme", "auto", "Follow this device", appearance.theme === "auto", () => choose({ theme: "auto" }))}
        {option("theme", "light", "Light", appearance.theme === "light", () => choose({ theme: "light" }))}
        {option("theme", "dark", "Dark", appearance.theme === "dark", () => choose({ theme: "dark" }))}
      </fieldset>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" className="h-5 w-5 accent-[var(--lf-primary)]" checked={appearance.contrast === "high"} onChange={(event) => choose({ contrast: event.target.checked ? "high" : "standard" })} />
        High contrast (larger text and buttons)
      </label>
    </Card>
  );
}
