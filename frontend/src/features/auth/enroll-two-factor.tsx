import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { authApi } from "@/api/auth";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/ui/page";

import { CodeInput } from "./code-input";
import { RecoveryCodes } from "./recovery-codes";

/** Scan the QR code with an authenticator app, then type the first code. */
export function EnrollTwoFactor({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  // The server keeps the same QR code until setup is finished, so reloading is safe.
  const enrollment = useQuery({ queryKey: ["two-factor-enrollment"], queryFn: () => authApi.startEnrollment(), staleTime: Infinity, retry: false });
  const confirm = useMutation({ mutationFn: () => authApi.confirmEnrollment(code) });

  if (confirm.data?.recovery_codes) {
    return <RecoveryCodes codes={confirm.data.recovery_codes} onDone={onDone} />;
  }
  if (enrollment.isPending) return <Loading what="Preparing your code" />;
  if (enrollment.isError) return <ErrorMessage error={enrollment.error} />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    confirm.mutate();
  };
  const showNewQrCode = async () => {
    const freshEnrollment = await authApi.startEnrollment(true);
    queryClient.setQueryData(["two-factor-enrollment"], freshEnrollment);
    confirm.reset();
    setCode("");
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <ol className="list-decimal space-y-1 pl-5 text-small">
        <li>Open an authenticator app on your phone (Google Authenticator, Microsoft Authenticator, Aegis, 1Password…).</li>
        <li>Scan this QR code.</li>
        <li>Type the 6-digit code the app shows.</li>
      </ol>
      {/* The SVG is made by our own server from a QR library, never from user input. */}
      <img
        alt="QR code for your authenticator app"
        className="mx-auto h-48 w-48 rounded-md bg-white p-2"
        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(enrollment.data.qr_code_svg)}`}
      />
      <details className="text-small">
        <summary className="cursor-pointer">Can't scan? Type this key instead</summary>
        <code className="mt-2 block break-all rounded bg-muted p-2">{enrollment.data.secret}</code>
      </details>
      <CodeInput value={code} onChange={setCode} autoFocus={false} />
      <ErrorMessage error={confirm.error} />
      <Button variant="primary" type="submit" size="large" disabled={confirm.isPending || code.replace(/\D/g, "").length !== 6}>
        Confirm
      </Button>
      {confirm.isError && (
        <p className="text-small text-muted-foreground">
          Still not working? Delete the LabFetch entry in your authenticator app, then{" "}
          <button type="button" className="text-primary underline" onClick={showNewQrCode}>show a new QR code</button> and scan it again.
        </p>
      )}
    </form>
  );
}
