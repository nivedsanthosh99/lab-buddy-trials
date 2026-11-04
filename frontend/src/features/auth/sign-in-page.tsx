import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";

import { authApi } from "@/api/auth";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Loading } from "@/components/ui/page";

import { AuthLayout } from "./auth-layout";
import { EnrollTwoFactor } from "./enroll-two-factor";
import { useRefreshSession, useSession } from "./session";
import { VerifyTwoFactor } from "./verify-two-factor";

type Step = "password" | "verify_two_factor" | "enroll_two_factor";

export function SignInPage() {
  const { data: session, isPending } = useSession();
  const refreshSession = useRefreshSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState<Step | null>(null);

  if (isPending) return <Loading />;
  if (session && !session.is_set_up) return <Navigate to="/setup" replace />;
  if (session?.signed_in && !session.needs_two_factor_enrollment) return <Navigate to="/" replace />;

  // Continue a sign-in that was half done (e.g. after a page reload).
  const currentStep: Step = step ?? (session?.needs_two_factor_enrollment ? "enroll_two_factor" : session?.pending_step ?? "password");
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo ?? "/";
  const finish = async () => {
    await refreshSession();
    navigate(returnTo, { replace: true });
  };

  if (currentStep === "verify_two_factor") {
    return (
      <AuthLayout title="Enter your code" subtitle="Open your authenticator app and type the 6-digit code for LabFetch.">
        <VerifyTwoFactor onSignedIn={finish} onStartAgain={() => setStep("password")} />
      </AuthLayout>
    );
  }
  if (currentStep === "enroll_two_factor") {
    return (
      <AuthLayout title="Set up your authenticator app" subtitle="Your lab asks everyone to use one. It takes a minute.">
        <EnrollTwoFactor onDone={finish} />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Sign in">
      {session?.demo_mode && (
        <div className="mb-4">
          <Alert tone="info">This is a demo. Sign in as <strong className="lf-mono">admin</strong> with password <strong className="lf-mono">admin</strong>.</Alert>
        </div>
      )}
      <PasswordStep onNextStep={(nextStep) => (nextStep === "signed_in" ? finish() : setStep(nextStep))} />
    </AuthLayout>
  );
}

function PasswordStep({ onNextStep }: { onNextStep: (nextStep: Step | "signed_in") => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const signIn = useMutation({
    mutationFn: () => authApi.signIn(email, password),
    onSuccess: (answer) => onNextStep(answer.next_step),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    signIn.mutate();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Email">
        {/* Plain text, not type="email": a demo install's owner signs in as "admin". */}
        <Input type="text" inputMode="email" autoCapitalize="none" autoComplete="username" required autoFocus value={email} onChange={(event) => setEmail(event.target.value)} />
      </Field>
      <Field label="Password">
        <Input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
      </Field>
      <ErrorMessage error={signIn.error} />
      <Button variant="primary" type="submit" size="large" disabled={signIn.isPending}>
        {signIn.isPending ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-small text-muted-foreground">Forgot your password? Ask your lab admin to send you a new invitation link.</p>
    </form>
  );
}
