import type { ImportResults } from "@/api/types";
import { Badge } from "@/components/ui/badge";

/** What the import will do (or did), row by row. Rows with problems are skipped. */
export function ImportResultsTable({ results }: { results: ImportResults }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap gap-2">
        <Badge tone="ok">✓ {results.rows_ok} ready</Badge>
        {results.rows_with_problems > 0 && <Badge tone="danger">⚠ {results.rows_with_problems} with problems (skipped)</Badge>}
      </p>
      <div className="max-h-96 overflow-auto rounded-md border border-border">
        <table className="w-full text-small">
          <thead className="sticky top-0 bg-card">
            <tr className="border-b border-border text-left"><th className="p-2">Row</th><th className="p-2">Name</th><th className="p-2">Goes to</th><th className="p-2">Problems</th></tr>
          </thead>
          <tbody>
            {results.rows.map((row) => (
              <tr key={row.row_number} className="border-b border-border">
                <td className="p-2">{row.row_number}</td>
                <td className="p-2">{row.name}</td>
                <td className="p-2">{row.place || "No location"}</td>
                <td className="p-2 text-danger-text">{row.problems.join(" ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {results.total_rows > results.rows.length && <p className="text-small text-muted-foreground">Showing the first {results.rows.length} of {results.total_rows} rows.</p>}
    </div>
  );
}
