import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router";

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
import { useRefreshSession } from "./session";

/** Someone opened the link their admin sent: they choose a password here. */
export function InvitationPage() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const refreshSession = useRefreshSession();
  const [password, setPassword] = useState("");
  const invitation = useQuery({ queryKey: ["invitation", token], queryFn: () => authApi.readInvitation(token), retry: false });
  const accept = useMutation({ mutationFn: () => authApi.acceptInvitation(token, password) });

  const finish = async () => {
    await refreshSession();
    navigate("/", { replace: true });
  };

  if (invitation.isPending) return <Loading />;
  if (invitation.isError) {
    return (
      <AuthLayout title="This link doesn't work">
        <ErrorMessage error={invitation.error} />
        <p className="mt-4 text-small text-muted-foreground">Ask your lab admin for a new invitation link.</p>
      </AuthLayout>
    );
  }
  if (accept.data?.next_step === "enroll_two_factor") {
    return (
      <AuthLayout title="Set up your authenticator app">
        <EnrollTwoFactor onDone={finish} />
      </AuthLayout>
    );
  }
  if (accept.data?.next_step === "signed_in") {
    return <FinishSignIn onFinish={finish} />;
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    accept.mutate();
  };
  return (
    <AuthLayout title={`Join ${invitation.data.lab_name}`} subtitle={`Welcome, ${invitation.data.display_name}. Choose a password for ${invitation.data.email}.`}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="New password" hint="At least 12 characters." error={(accept.error as ApiError | null)?.fields?.password}>
          <Input type="password" autoComplete="new-password" required minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} />
        </Field>
        <ErrorMessage error={accept.error} />
        <Button variant="primary" type="submit" size="large" disabled={accept.isPending}>Set password</Button>
      </form>
    </AuthLayout>
  );
}
