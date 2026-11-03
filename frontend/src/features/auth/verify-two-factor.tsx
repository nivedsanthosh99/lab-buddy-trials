import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { authApi } from "@/api/auth";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { CodeInput } from "./code-input";

type VerifyTwoFactorProps = { onSignedIn: () => void; onStartAgain: () => void };

export function VerifyTwoFactor({ onSignedIn, onStartAgain }: VerifyTwoFactorProps) {
  const [usingRecoveryCode, setUsingRecoveryCode] = useState(false);
  const [code, setCode] = useState("");
  const verify = useMutation({
    mutationFn: () => (usingRecoveryCode ? authApi.useRecoveryCode(code) : authApi.verifyCode(code)),
    onSuccess: onSignedIn,
    onError: () => setCode(""),
  });
  const expired = (verify.error as { code?: string } | null)?.code === "sign_in_expired";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    verify.mutate();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {usingRecoveryCode ? (
        <Field label="Recovery code" hint="One of the codes you saved when you set up the app, like K7QM-2XRP-H4TD.">
          <Input autoFocus autoComplete="off" value={code} onChange={(event) => setCode(event.target.value)} />
        </Field>
      ) : (
        <CodeInput value={code} onChange={setCode} />
      )}
      <ErrorMessage error={verify.error} />
      {expired ? (
        <Button variant="primary" onClick={onStartAgain}>Start again</Button>
      ) : (
        <Button variant="primary" type="submit" size="large" disabled={verify.isPending || !code.trim()}>
          Sign in
        </Button>
      )}
      <button type="button" className="text-small text-primary underline" onClick={() => { setUsingRecoveryCode(!usingRecoveryCode); setCode(""); }}>
        {usingRecoveryCode ? "Use my authenticator app instead" : "Lost your phone? Use a recovery code"}
      </button>
    </form>
  );
}
