import type { LabelTemplate } from "@/api/types";
import { cn } from "@/lib/cn";

/**
 * For half-used label sheets: click the first label that's still on the
 * sheet. Labels before it are skipped (shown dashed: they're already gone).
 */
export function StartPositionPicker({ template, skipFirst, onChange }: { template: LabelTemplate; skipFirst: number; onChange: (skipFirst: number) => void }) {
  if (template.layout !== "sheet") return null;
  const positions = Array.from({ length: template.labels_per_page }, (_, index) => index);
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">Start printing at</legend>
      <p className="mb-2 text-sm text-ink-muted">Using a sheet that's partly used? Click the first label still on it.</p>
      <div className="inline-grid gap-0.5 rounded-control border border-line bg-white p-1" style={{ gridTemplateColumns: `repeat(${template.columns}, minmax(0, 1fr))` }}>
        {positions.map((position) => (
          <button
            key={position}
            type="button"
            aria-label={`Label ${position + 1}`}
            aria-pressed={position === skipFirst}
            onClick={() => onChange(position)}
            className={cn(
              "h-3 w-6 rounded-sm border",
              position < skipFirst ? "border-dashed border-line-strong bg-transparent" : "border-line-strong bg-brand-soft",
              position === skipFirst && "border-2 border-brand bg-brand",
            )}
          />
        ))}
      </div>
      <p className="mt-1 text-sm" role="status">Starting at label {skipFirst + 1}.</p>
    </fieldset>
  );
}
