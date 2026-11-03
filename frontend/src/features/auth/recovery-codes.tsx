import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { saveBlob } from "@/lib/download";

/** Shown once after setting up the app. The codes are never shown again. */
export function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [hasSavedThem, setHasSavedThem] = useState(false);
  const download = () => saveBlob(new Blob([`Lab Buddy recovery codes\n\n${codes.join("\n")}\n`], { type: "text/plain" }), "lab-buddy-recovery-codes.txt");

  return (
    <div className="flex flex-col gap-4">
      <Alert tone="info">
        If you lose your phone, each of these codes lets you sign in once. Keep them somewhere safe. They won't be shown again.
      </Alert>
      <ul className="grid grid-cols-2 gap-2 rounded-control border border-line bg-canvas p-3 font-mono text-sm">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <Button variant="secondary" onClick={download}>Download as a text file</Button>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={hasSavedThem} onChange={(event) => setHasSavedThem(event.target.checked)} className="h-5 w-5" />
        I've saved my recovery codes
      </label>
      <Button disabled={!hasSavedThem} onClick={onDone}>Continue</Button>
    </div>
  );
}
