import { useQuery } from "@tanstack/react-query";
import { Download, Printer, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { itemsApi } from "@/api/items";
import { transferApi } from "@/api/transfer";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, Loading, PageHeader } from "@/components/ui/page";
import { usePermissions } from "@/features/auth/session";
import { saveBlob } from "@/lib/download";

import { FacetRail } from "./facet-rail";
import { ResultsTable } from "./results-table";

const FLAG_LABELS: Record<string, string> = { low_stock: "Below low-stock level", expiring: "Expiring or expired" };

/** The most-used screen: search, filters with live counts, and a sortable table. */
export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const permissions = usePermissions();
  const query = searchParams.get("q") ?? "";
  const [typedText, setTypedText] = useState(query);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const filters = {
    q: query,
    item_type: searchParams.get("type") ?? "",
    status: searchParams.get("status") || "in_storage_or_taken_out",
    owner: searchParams.get("owner") ?? "",
    flag: (searchParams.get("flag") ?? "") as "" | "low_stock" | "expiring",
    sort: searchParams.get("sort") ?? "name",
    page: Number(searchParams.get("page") ?? 1),
    facets: "true" as const,
  };

  const updateParams = (changes: Record<string, string>) => {
    const nextParams = new URLSearchParams(searchParams);
    for (const [name, value] of Object.entries(changes)) {
      if (value) nextParams.set(name, value);
      else nextParams.delete(name);
    }
    setSearchParams(nextParams, { replace: true });
  };

  // Typing in the top bar changes ?q=; keep this box in step with it.
  useEffect(() => setTypedText(query), [query]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (typedText !== query) updateParams({ q: typedText, page: "1" });
    }, 180);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typedText]);

  const results = useQuery({ queryKey: ["items", "search", filters], queryFn: () => itemsApi.search(filters) });
  const toggleSelected = (itemId: number) => {
    const nextSelection = new Set(selectedIds);
    if (nextSelection.has(itemId)) nextSelection.delete(itemId);
    else nextSelection.add(itemId);
    setSelectedIds(nextSelection);
  };
  const sortBy = (column: string) => {
    const nextSort = filters.sort === column ? `-${column}` : filters.sort === `-${column}` ? "" : column;
    updateParams({ sort: nextSort });
  };
  const exportResults = async () =>
    saveBlob(await transferApi.exportItems({ q: query, item_type: filters.item_type, status: filters.status, flag: filters.flag }), "labfetch-items.csv");

  return (
    <>
      <PageHeader
        title="Search & browse"
        meta={results.data ? `${results.data.count} records` : "— records"}
        actions={
          <>
            {selectedIds.size > 0 && permissions.hasAnywhere("labels.print") && (
              <Link to={`/labels?items=${[...selectedIds].join(",")}`}>
                <Button variant="primary"><Printer aria-hidden className="h-4 w-4" /> Print {selectedIds.size} labels</Button>
              </Link>
            )}
            {permissions.hasLabWide("data.export") && <Button onClick={exportResults}><Download aria-hidden className="h-4 w-4" /> Export to CSV</Button>}
          </>
        }
      />
      <label className="relative mb-3 block">
        <span className="sr-only">Search</span>
        <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus type="search" className="pl-9 pr-9" placeholder="Search names, IDs, notes, lot numbers, other names…" value={typedText} onChange={(event) => setTypedText(event.target.value)} />
        {typedText && (
          <button type="button" aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setTypedText("")}>
            <X aria-hidden className="h-4 w-4" />
          </button>
        )}
      </label>
      {filters.flag && (
        <p className="mb-3">
          <span className="inline-flex h-7 items-center gap-1 rounded-sm bg-muted px-2 text-small">
            {FLAG_LABELS[filters.flag]}
            <button type="button" aria-label="Remove this filter" className="hover:text-danger-text" onClick={() => updateParams({ flag: "", page: "1" })}><X aria-hidden className="h-3.5 w-3.5" /></button>
          </span>
        </p>
      )}

      <div className="flex flex-col gap-6 lg:flex-row">
        <FacetRail
          facets={results.data?.facets}
          chosenType={filters.item_type}
          chosenStatus={searchParams.get("status") ?? "in_storage_or_taken_out"}
          onlyMine={filters.owner === "me"}
          onChange={updateParams}
        />
        <div className="min-w-0 flex-1">
          {results.isPending && <Loading what="Searching" />}
          <ErrorMessage error={results.error} />
          {results.data && results.data.results.length === 0 && (
            <>
              <EmptyState
                title={query ? `Nothing for “${query}”` : "No records match these filters"}
                description={results.data.suggestions?.length ? undefined : "Try fewer filters, or a shorter search."}
              />
              {results.data.suggestions && results.data.suggestions.length > 0 && (
                <p className="mt-3">
                  Did you mean{" "}
                  {results.data.suggestions.map((suggestion) => (
                    <Button key={suggestion} size="small" className="mx-1" onClick={() => setTypedText(suggestion)}>{suggestion}</Button>
                  ))}
                  ?
                </p>
              )}
            </>
          )}
          {results.data && results.data.results.length > 0 && (
            <>
              <ResultsTable items={results.data.results} sort={filters.sort} onSort={sortBy} selectedIds={selectedIds} onToggleSelected={toggleSelected} />
              <div className="mt-3 flex items-center gap-3">
                <span className="lf-mono text-small text-muted-foreground">Showing {results.data.results.length} of {results.data.count}</span>
                {results.data.previous && <Button size="small" onClick={() => updateParams({ page: String(filters.page - 1) })}>Previous</Button>}
                {results.data.next && <Button size="small" onClick={() => updateParams({ page: String(filters.page + 1) })}>Next</Button>}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
