import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download, Upload } from "lucide-react";
import { useState } from "react";

import { transferApi, type UploadedImport } from "@/api/transfer";
import type { ImportResults } from "@/api/types";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page";
import { usePermissions } from "@/features/auth/session";
import { containersFrom, pathName, useStorageTree } from "@/features/storage/use-storage-tree";
import { saveBlob } from "@/lib/download";

import { ColumnMatching } from "./column-matching";
import { ImportResultsTable } from "./import-results";

/** Import: upload → match columns → preview → save (and undo). Plus export and backup. */
export function ImportPage() {
  const permissions = usePermissions();
  return (
    <>
      <PageHeader title="Import & export" subtitle="Bring in your spreadsheets. Take everything out at any time." />
      <div className="flex flex-col gap-6">
        {permissions.hasLabWide("data.import") && <ImportCard />}
        <ExportCard />
      </div>
    </>
  );
}

function ImportCard() {
  const queryClient = useQueryClient();
  const tree = useStorageTree();
  const [file, setFile] = useState<File | null>(null);
  const [targetBoxId, setTargetBoxId] = useState<number | null>(null);
  const [uploaded, setUploaded] = useState<UploadedImport | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<ImportResults | null>(null);
  const [savedCount, setSavedCount] = useState<number | null>(null);

  const upload = useMutation({
    mutationFn: () => transferApi.upload(file!, targetBoxId),
    onSuccess: (answer) => { setUploaded(answer); setMapping(answer.job.column_mapping); setPreview(null); setSavedCount(null); },
  });
  const runPreview = useMutation({ mutationFn: () => transferApi.preview(uploaded!.job.id, mapping, targetBoxId), onSuccess: (answer) => setPreview(answer.results) });
  const save = useMutation({
    mutationFn: () => transferApi.save(uploaded!.job.id, mapping, targetBoxId),
    onSuccess: (answer) => { setSavedCount(answer.job.created_item_ids.length); void queryClient.invalidateQueries(); },
  });
  const undo = useMutation({ mutationFn: () => transferApi.undo(uploaded!.job.id), onSuccess: () => { setSavedCount(null); setUploaded(null); void queryClient.invalidateQueries(); } });
  const startOver = () => { setUploaded(null); setPreview(null); setSavedCount(null); setFile(null); };

  return (
    <Card draft={!savedCount}>
      <CardTitle>Import from a spreadsheet</CardTitle>
      {!uploaded && (
        <div className="flex flex-col gap-4">
          <Field label="File" hint="A .csv or .xlsx file with a header row. Up to 5,000 rows.">
            <Input type="file" accept=".csv,.xlsx,.tsv,.txt" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </Field>
          <Field label="Put everything in" optional hint="Used for rows without a Location column. Slots fill in order.">
            <Select value={targetBoxId ?? ""} onChange={(event) => setTargetBoxId(event.target.value ? Number(event.target.value) : null)}>
              <option value="">Use the Location column</option>
              {containersFrom(tree.nodes).map((box) => <option key={box.id} value={box.id}>{pathName(tree.nodes, box)}</option>)}
            </Select>
          </Field>
          <ErrorMessage error={upload.error} />
          <Button variant="primary" disabled={!file || upload.isPending} onClick={() => upload.mutate()}><Upload aria-hidden className="h-4 w-4" /> Upload</Button>
        </div>
      )}
      {uploaded && savedCount === null && (
        <div className="flex flex-col gap-4">
          <p><strong>{uploaded.job.file_name}</strong>: {uploaded.row_count} rows. Check what each column means.</p>
          <ColumnMatching headers={uploaded.job.headers} sampleRows={uploaded.sample_rows} targets={uploaded.targets} mapping={mapping} onChange={(nextMapping) => { setMapping(nextMapping); setPreview(null); }} />
          <ErrorMessage error={runPreview.error ?? save.error} />
          {preview && <ImportResultsTable results={preview} />}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={startOver}>Start over</Button>
            <Button variant="secondary" disabled={runPreview.isPending} onClick={() => runPreview.mutate()}>Preview</Button>
            <Button variant="primary" disabled={!preview || preview.rows_ok === 0 || save.isPending} onClick={() => save.mutate()}>Import {preview?.rows_ok ?? ""} items</Button>
          </div>
        </div>
      )}
      {savedCount !== null && (
        <div className="flex flex-col gap-3">
          <Alert tone="success">Imported {savedCount} items.</Alert>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => undo.mutate()} disabled={undo.isPending}>Undo this import</Button>
            <Button variant="primary" onClick={startOver}>Import another file</Button>
          </div>
          <ErrorMessage error={undo.error} />
        </div>
      )}
    </Card>
  );
}

function ExportCard() {
  const permissions = usePermissions();
  const exportAll = useMutation({ mutationFn: () => transferApi.exportItems({ status: "any" }), onSuccess: (blob) => saveBlob(blob, "labfetch-items.csv") });
  const backup = useMutation({ mutationFn: transferApi.downloadBackup, onSuccess: (blob) => saveBlob(blob, `labfetch-backup-${new Date().toISOString().slice(0, 10)}.sqlite3`) });
  return (
    <Card>
      <CardTitle>Export</CardTitle>
      <div className="flex flex-wrap gap-2">
        {permissions.hasLabWide("data.export") && <Button variant="secondary" onClick={() => exportAll.mutate()}><Download aria-hidden className="h-4 w-4" /> Every item as CSV</Button>}
        {permissions.hasLabWide("admin.backups") && <Button variant="secondary" onClick={() => backup.mutate()}><Download aria-hidden className="h-4 w-4" /> Full backup</Button>}
      </div>
      <p className="mt-2 text-small text-muted-foreground">To export one box or a search, use the Find page.</p>
      <ErrorMessage error={exportAll.error ?? backup.error} />
    </Card>
  );
}
