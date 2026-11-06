import { Check } from "lucide-react";

import type { LabelSampleRow, LabelTemplate } from "@/api/types";
import { cn } from "@/lib/cn";

import { labelSizeOf, tidyMm } from "./designer/geometry";
import { LabelFace } from "./designer/label-face";

const PICTURE_BOX = { width: 150, height: 90 };

/**
 * Templates as pictures, each drawn with a real item from the queue, so you
 * choose by what the label will look like rather than by name.
 */
export function TemplatePicker({ templates, chosenId, sampleRow, onChoose }: { templates: LabelTemplate[]; chosenId: number | null; sampleRow: LabelSampleRow | undefined; onChoose: (templateId: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Label template" className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-3">
      {templates.map((template) => {
        const size = labelSizeOf(template);
        const scale = Math.min(PICTURE_BOX.width / size.widthPx, PICTURE_BOX.height / size.heightPx, 3);
        const isChosen = template.id === chosenId;
        return (
          <button
            key={template.id}
            type="button"
            role="radio"
            aria-checked={isChosen}
            onClick={() => onChoose(template.id)}
            className={cn(
              "relative flex flex-col items-center gap-2 rounded-lg border bg-card p-3 text-left transition-[box-shadow,border-color]",
              isChosen ? "border-[var(--lf-primary)] shadow-[0_0_0_2px_var(--lf-primary)]" : "border-border hover:border-input hover:shadow-[var(--lf-shadow-sm)]",
            )}
          >
            {isChosen && (
              <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-[var(--lf-primary)] text-[var(--lf-on-primary)]">
                <Check aria-hidden className="h-3.5 w-3.5" />
              </span>
            )}
            <span className="grid place-items-center rounded-md bg-muted p-2" style={{ width: PICTURE_BOX.width + 16, height: PICTURE_BOX.height + 16 }}>
              {sampleRow ? <LabelFace size={size} elements={template.elements} row={sampleRow} scale={scale} /> : null}
            </span>
            <span className="w-full">
              <span className="block truncate text-small font-bold">{template.name}</span>
              <span className="lf-mono block text-caption text-muted-foreground">
                {tidyMm(template.label_width_mm)} × {tidyMm(template.label_height_mm)} mm{template.layout === "sheet" ? ` · ${template.labels_per_page} per sheet` : ""}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
