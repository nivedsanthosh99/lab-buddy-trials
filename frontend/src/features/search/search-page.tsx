import { useQuery } from "@tanstack/react-query";
import { Download, Printer, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { itemsApi } from "@/api/items";
import { transferApi } from "@/api/transfer";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Loading, PageHeader } from "@/components/ui/page";
import { usePermissions } from "@/features/auth/session";
import { ItemList } from "@/features/items/item-list";
import { useItemTypes } from "@/features/items/use-item-types";
import { saveBlob } from "@/lib/download";

/** One box that searches names, other names, notes, IDs and custom fields. */
export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const permissions = usePermissions();
  const itemTypes = useItemTypes();
  const [typedText, setTypedText] = useState(searchParams.get("q") ?? "");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const toggleSelected = (itemId: number) => {
    const nextSelection = new Set(selectedIds);
    if (nextSelection.has(itemId)) nextSelection.delete(itemId);
    else nextSelection.add(itemId);
    setSelectedIds(nextSelection);
  };
  const query = searchParams.get("q") ?? "";
  const itemType = searchParams.get("type") ?? "";
  const status = searchParams.get("status") ?? "in_storage_or_taken_out";
  const page = Number(searchParams.get("page") ?? 1);

  // Search shortly after typing stops, so every key press doesn't hit the server.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (typedText !== query) updateParams({ q: typedText, page: "1" });
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typedText]);

  const updateParams = (changes: Record<string, string>) => {
    const nextParams = new URLSearchParams(searchParams);
    for (const [name, value] of Object.entries(changes)) {
      if (value) nextParams.set(name, value);
      else nextParams.delete(name);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const filters = { q: query, item_type: itemType, status, page };
  const results = useQuery({ queryKey: ["items", "search", filters], queryFn: () => itemsApi.search(filters) });
  const exportResults = async () => saveBlob(await transferApi.exportItems({ q: query, item_type: itemType, status }), "labfetch-items.csv");

  return (
    <>
      <PageHeader
        title="Find"
        actions={
          <>
            {selectedIds.size > 0 && permissions.hasAnywhere("labels.print") && (
              <Link to={`/labels?items=${[...selectedIds].join(",")}`}>
                <Button variant="primary"><Printer aria-hidden className="h-4 w-4" /> Print {selectedIds.size} labels</Button>
              </Link>
            )}
            {permissions.hasLabWide("data.export") && <Button variant="secondary" onClick={exportResults}><Download aria-hidden className="h-4 w-4" /> Export these to CSV</Button>}
          </>
        }
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search</span>
          <Search aria-hidden className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input autoFocus type="search" className="h-11 pl-9 text-body" placeholder="Name, ID, note, lot number…" value={typedText} onChange={(event) => setTypedText(event.target.value)} />
        </label>
        <Select aria-label="Type" className="h-11 sm:w-44" value={itemType} onChange={(event) => updateParams({ type: event.target.value, page: "1" })}>
          <option value="">All types</option>
          {itemTypes.data?.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
        </Select>
        <Select aria-label="Status" className="h-11 sm:w-44" value={status} onChange={(event) => updateParams({ status: event.target.value, page: "1" })}>
          <option value="in_storage_or_taken_out">In storage</option>
          <option value="used_up">Used up</option>
          <option value="disposed">Disposed</option>
          <option value="any">Everything</option>
        </Select>
      </div>
      {results.isPending && <Loading what="Searching" />}
      <ErrorMessage error={results.error} />
      {results.data && (
        <>
          {results.data.suggestions && results.data.suggestions.length > 0 && (
            <p className="mb-3">
              Did you mean{" "}
              {results.data.suggestions.map((suggestion, index) => (
                <span key={suggestion}>
                  {index > 0 && " or "}
                  <button type="button" className="font-semibold text-primary underline" onClick={() => setTypedText(suggestion)}>{suggestion}</button>
                </span>
              ))}
              ?
            </p>
          )}
          <p className="mb-2 text-small text-muted-foreground" role="status">{results.data.count} found</p>
          <ItemList items={results.data.results} emptyMessage={query ? "Nothing matches." : "Nothing here yet."} selectedIds={selectedIds} onToggleSelected={toggleSelected} />
          <div className="mt-4 flex gap-2">
            {results.data.previous && <Button variant="secondary" onClick={() => updateParams({ page: String(page - 1) })}>Previous</Button>}
            {results.data.next && <Button variant="secondary" onClick={() => updateParams({ page: String(page + 1) })}>Next</Button>}
          </div>
        </>
      )}
    </>
  );
}
