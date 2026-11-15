import type { ReactNode } from "react";

import type { Facets } from "@/api/types";

type FacetRailProps = {
  facets: Facets | undefined;
  chosenType: string;
  chosenStatus: string;
  onlyMine: boolean;
  onChange: (changes: Record<string, string>) => void;
};

/** Filters with live counts. An option with nothing in it dims but stays visible. */
export function FacetRail({ facets, chosenType, chosenStatus, onlyMine, onChange }: FacetRailProps) {
  const anythingChosen = chosenType || chosenStatus !== "in_storage_or_taken_out" || onlyMine;
  return (
    <aside aria-label="Filters" data-tour="search-facets" className="flex w-full shrink-0 flex-col gap-5 lg:w-[232px]">
      <FacetGroup title="Type">
        {facets?.item_type.map((option) => (
          <FacetOption
            key={option.id ?? "none"}
            label={option.name}
            count={option.count}
            checked={chosenType === String(option.id)}
            disabled={option.id === null}
            onToggle={() => onChange({ type: chosenType === String(option.id) ? "" : String(option.id), page: "1" })}
          />
        ))}
      </FacetGroup>
      <FacetGroup title="Status">
        {facets?.status.map((option) => (
          <FacetOption
            key={option.value}
            label={option.name}
            count={option.count}
            checked={chosenStatus === option.value}
            onToggle={() => onChange({ status: chosenStatus === option.value ? "" : option.value, page: "1" })}
          />
        ))}
      </FacetGroup>
      <FacetGroup title="Owner">
        <FacetOption label="Only mine" checked={onlyMine} onToggle={() => onChange({ owner: onlyMine ? "" : "me", page: "1" })} />
      </FacetGroup>
      <button
        type="button"
        className="self-start text-small text-primary underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
        disabled={!anythingChosen}
        title={anythingChosen ? undefined : "No filters are on"}
        onClick={() => onChange({ type: "", status: "", owner: "", flag: "", page: "1" })}
      >
        Clear all
      </button>
    </aside>
  );
}

function FacetGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-caption font-bold uppercase tracking-wider text-muted-foreground">{title}</legend>
      <div className="flex flex-col">{children}</div>
    </fieldset>
  );
}

function FacetOption({ label, count, checked, disabled, onToggle }: { label: string; count?: number; checked: boolean; disabled?: boolean; onToggle: () => void }) {
  const isEmpty = count === 0 && !checked;
  return (
    <label className={`flex min-h-8 cursor-pointer items-center gap-2 rounded-sm px-1 text-small hover:bg-muted ${isEmpty || disabled ? "cursor-default text-muted-foreground opacity-60 hover:bg-transparent" : ""}`}>
      <input type="checkbox" className="h-4 w-4 accent-[var(--lf-primary)]" checked={checked} disabled={isEmpty || disabled} onChange={onToggle} />
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && <span className="lf-mono text-caption text-muted-foreground">{count}</span>}
    </label>
  );
}
