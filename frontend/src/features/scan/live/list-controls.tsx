import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Save } from "lucide-react";
import { useState, type FormEvent } from "react";

import { liveScansApi, type LiveScanList } from "@/api/scanning";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { CURRENT_LIVE_LIST_KEY, SAVED_LISTS_KEY } from "./use-live-scan-list";

type Ending = "end" | "start-new" | null;

/** Name and save the open list; end it, or start a new one, after confirming. */
export function ListControls({ list, onStartNew }: { list: LiveScanList; onStartNew: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(list.name);
  const [ending, setEnding] = useState<Ending>(null);
  // The open list, the saved lists and this list's own scans all change.
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: CURRENT_LIVE_LIST_KEY }),
    queryClient.invalidateQueries({ queryKey: SAVED_LISTS_KEY }),
    queryClient.invalidateQueries({ queryKey: ["live-scans", list.id] }),
  ]);
  const save = useMutation({ mutationFn: (newName: string) => liveScansApi.save(list.id, newName), onSuccess: refresh });
  const isSaved = !!list.name || (save.isSuccess && !!save.data.list.name);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) save.mutate(name.trim());
  };

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={submit} className="flex flex-col gap-2" data-tour="live-save">
        <Field label="Save this list as">
          <Input value={name} placeholder="e.g. Freezer A audit, 14 Nov" maxLength={120} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Button type="submit" disabled={!name.trim() || save.isPending || name.trim() === (save.data?.list.name ?? list.name)}>
          {isSaved && name.trim() === (save.data?.list.name ?? list.name) ? <><Check aria-hidden className="h-4 w-4" /> Saved</> : <><Save aria-hidden className="h-4 w-4" /> Save list</>}
        </Button>
        <p className="text-caption text-muted-foreground">Saved lists stay under “Saved lists” after they end. Unsaved ones are cleared when you start a new list.</p>
        <ErrorMessage error={save.error} />
      </form>
      <div className="flex flex-col gap-1 border-t border-border pt-3">
        <Button onClick={() => setEnding("start-new")}>Start a new list</Button>
        <Button variant="ghost" onClick={() => setEnding("end")}>End this list</Button>
      </div>
      {ending && (
        <ConfirmEnding
          list={list}
          isSaved={isSaved}
          mode={ending}
          onCancel={() => setEnding(null)}
          onConfirmed={async (saveAs) => {
            if (saveAs) await liveScansApi.save(list.id, saveAs);
            if (ending === "end") await liveScansApi.end(list.id);
            setEnding(null);
            await refresh();
            if (ending === "start-new") onStartNew();
          }}
        />
      )}
    </div>
  );
}

function ConfirmEnding({ list, isSaved, mode, onCancel, onConfirmed }: { list: LiveScanList; isSaved: boolean; mode: "end" | "start-new"; onCancel: () => void; onConfirmed: (saveAs: string | null) => Promise<void> }) {
  const [saveAs, setSaveAs] = useState("");
  const confirm = useMutation({ mutationFn: (name: string | null) => onConfirmed(name) });
  const title = mode === "end" ? "End this list?" : "Start a new list?";
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()} title={title}>
      <div className="flex flex-col gap-4 text-small">
        <p>
          {mode === "end" ? "Your phone stops sending scans to it." : "This list ends, and your phone sends scans to the new one."}{" "}
          It has {list.scan_count} {list.scan_count === 1 ? "scan" : "scans"}.
        </p>
        {isSaved ? (
          <Alert tone="success">It's saved, so you'll find it under “Saved lists”.</Alert>
        ) : (
          <>
            <Alert tone="warning">It isn't saved: it will be cleared when you start a new list. Give it a name to keep it.</Alert>
            <Field label="Save it as (optional)">
              <Input autoFocus value={saveAs} maxLength={120} placeholder="Leave empty to not keep it" onChange={(event) => setSaveAs(event.target.value)} />
            </Field>
          </>
        )}
        <ErrorMessage error={confirm.error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>Keep scanning</Button>
          <Button variant="primary" disabled={confirm.isPending} onClick={() => confirm.mutate(saveAs.trim() || null)}>
            {saveAs.trim() ? `Save and ${mode === "end" ? "end" : "start new"}` : mode === "end" ? "End the list" : "Start a new list"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
