import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";

import { authApi } from "@/api/auth";
import type { ApiError } from "@/api/http";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Loading } from "@/components/ui/page";

import { AuthLayout } from "./auth-layout";
import { EnrollTwoFactor } from "./enroll-two-factor";
import { FinishSignIn } from "./finish-sign-in";
import { useRefreshSession, useSession } from "./session";

/** First run: whoever opens a new install first names the lab and becomes its owner. */
export function SetupPage() {
  const { data: session, isPending } = useSession();
  const refreshSession = useRefreshSession();
  const navigate = useNavigate();
  const [form, setForm] = useState({ setup_token: "", lab_name: "", display_name: "", email: "", password: "" });
  const setUp = useMutation({ mutationFn: () => authApi.setUp(form) });
  // Only installs that set LABFETCH_SETUP_TOKEN ask for a token.
  const setupStatus = useQuery({ queryKey: ["setup-status"], queryFn: authApi.setupStatus, staleTime: Infinity });

  if (isPending) return <Loading />;
  if (session?.is_set_up && !setUp.isSuccess) return <Navigate to="/sign-in" replace />;

  const finish = async () => {
    await refreshSession();
    navigate("/", { replace: true });
  };

  if (setUp.data?.next_step === "enroll_two_factor") {
    return (
      <AuthLayout title="Protect your account" subtitle="Set up an authenticator app for the owner account.">
        <EnrollTwoFactor onDone={finish} />
      </AuthLayout>
    );
  }
  if (setUp.data?.next_step === "signed_in") {
    return <FinishSignIn onFinish={finish} />;
  }

  const fieldErrors = (setUp.error as ApiError | null)?.fields ?? {};
  const update = (fieldName: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [fieldName]: event.target.value });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setUp.mutate();
  };

  return (
    <AuthLayout title="Welcome to LabFetch" subtitle="Set up your lab. You'll be its owner.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        {setupStatus.data?.needs_setup_token && (
          <Field label="Setup token" hint="The LABFETCH_SETUP_TOKEN set on the server when LabFetch was installed." error={fieldErrors.setup_token}>
            <Input required type="password" autoComplete="off" value={form.setup_token} onChange={update("setup_token")} />
          </Field>
        )}
        <Field label="Lab name" error={fieldErrors.lab_name}>
          <Input required placeholder="e.g. Sharma Lab" value={form.lab_name} onChange={update("lab_name")} />
        </Field>
        <Field label="Your name" error={fieldErrors.display_name}>
          <Input required autoComplete="name" value={form.display_name} onChange={update("display_name")} />
        </Field>
        <Field label="Your email" error={fieldErrors.email}>
          <Input required type="email" autoComplete="username" value={form.email} onChange={update("email")} />
        </Field>
        <Field label="Password" hint="At least 12 characters. A short sentence works well." error={fieldErrors.password}>
          <Input required type="password" autoComplete="new-password" minLength={12} value={form.password} onChange={update("password")} />
        </Field>
        <ErrorMessage error={setUp.error} />
        <Button variant="primary" type="submit" size="large" disabled={setUp.isPending}>Create lab</Button>
      </form>
    </AuthLayout>
  );
}
