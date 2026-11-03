import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { adminApi } from "@/api/admin";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Loading, PageHeader } from "@/components/ui/page";
import { formatDateTime } from "@/lib/format";

const EVENT_AREAS = [
  { prefix: "", label: "Everything" }, { prefix: "account.", label: "Sign-ins and accounts" }, { prefix: "access.", label: "Roles and access" },
  { prefix: "people.", label: "People and groups" }, { prefix: "item.", label: "Items" }, { prefix: "storage.", label: "Storage" },
  { prefix: "data.", label: "Import and export" }, { prefix: "admin.", label: "Backups" },
];

/** Everything that happened, newest first. Entries can't be changed or deleted. */
export function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [kindPrefix, setKindPrefix] = useState("");
  const log = useQuery({ queryKey: ["audit-log", page, kindPrefix], queryFn: () => adminApi.auditLog(page, kindPrefix || undefined) });

  return (
    <>
      <PageHeader
        title="Audit log"
        actions={
          <Select aria-label="Show" value={kindPrefix} onChange={(event) => { setKindPrefix(event.target.value); setPage(1); }}>
            {EVENT_AREAS.map((area) => <option key={area.prefix} value={area.prefix}>{area.label}</option>)}
          </Select>
        }
      />
      {log.isPending && <Loading />}
      <ErrorMessage error={log.error} />
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-small">
          <thead><tr className="border-b border-border text-left"><th className="p-2">When</th><th className="p-2">Who</th><th className="p-2">What</th></tr></thead>
          <tbody>
            {log.data?.results.map((event) => (
              <tr key={event.id} className="border-b border-border">
                <td className="whitespace-nowrap p-2">{formatDateTime(event.created_at)}</td>
                <td className="p-2">{event.actor_name ?? "—"}</td>
                <td className="p-2">{event.summary}{event.reason && <span className="text-muted-foreground"> · “{event.reason}”</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex gap-2">
        {log.data?.previous && <Button variant="secondary" onClick={() => setPage(page - 1)}>Newer</Button>}
        {log.data?.next && <Button variant="secondary" onClick={() => setPage(page + 1)}>Older</Button>}
      </div>
    </>
  );
}
