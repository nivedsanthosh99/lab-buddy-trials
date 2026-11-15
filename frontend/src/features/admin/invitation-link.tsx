import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/** The link is shown once. Only a hash of it is kept on the server. */
export function InvitationLink({ path, personName }: { path: string; personName: string }) {
  const [copied, setCopied] = useState(false);
  const fullLink = `${window.location.origin}${path}`;
  const copy = async () => { await navigator.clipboard.writeText(fullLink); setCopied(true); };
  return (
    <div className="flex flex-col gap-3">
      <Alert tone="success">Send this link to {personName}. It works once and expires in 7 days.</Alert>
      <code className="break-all rounded-md bg-muted p-3 text-small">{fullLink}</code>
      <Button variant="primary" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</Button>
      <p className="text-small text-muted-foreground">This link won't be shown again. If it's lost, make a new one from the People page.</p>
    </div>
  );
}
