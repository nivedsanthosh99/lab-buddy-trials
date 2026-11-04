import { Copy, Plus, Trash2 } from "lucide-react";

import type { LabelTemplate } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

import { PLACEHOLDER_ROW } from "./element-visual";
import { countOf, labelSizeOf, tidyMm } from "./geometry";
import { LabelFace } from "./label-face";

type TemplateListProps = {
  templates: LabelTemplate[];
  openId: number | null;
  hasUnsavedChanges: boolean;
  canEdit: boolean;
  onOpen: (templateId: number) => void;
  onNew: () => void;
  onDuplicate: (templateId: number) => void;
  onDelete: (templateId: number) => void;
};

const PREVIEW_WIDTH = 176;
const PREVIEW_HEIGHT = 64;

/** Every template with a true scaled preview of its saved design. */
export function TemplateList({ templates, openId, hasUnsavedChanges, canEdit, onOpen, onNew, onDuplicate, onDelete }: TemplateListProps) {
  return (
    <section aria-label="Templates" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-caption font-bold uppercase tracking-wider text-muted-foreground">Templates</p>
        {canEdit && <Button size="small" variant="ghost" onClick={onNew}><Plus aria-hidden className="h-3.5 w-3.5" /> New blank</Button>}
      </div>
      <ul className="flex flex-col gap-2">
        {templates.map((template) => {
          const size = labelSizeOf(template);
          const scale = Math.min(PREVIEW_WIDTH / size.widthPx, PREVIEW_HEIGHT / size.heightPx, 2);
          const isOpen = template.id === openId;
          return (
            <li key={template.id}>
              <div className={cn("rounded-md border p-2", isOpen ? "border-primary bg-muted shadow-[inset_3px_0_0_var(--lf-primary)]" : "border-border hover:bg-muted")}>
                <button type="button" onClick={() => onOpen(template.id)} className="flex w-full flex-col items-start gap-2 text-left" aria-current={isOpen} aria-label={`${template.name}, ${tidyMm(template.label_width_mm)} × ${tidyMm(template.label_height_mm)} mm`}>
                  <span aria-hidden className="contents">
                  <span className="grid w-full place-items-center rounded-sm bg-[repeating-linear-gradient(45deg,transparent_0_6px,rgb(0_0_0/.03)_6px_12px)] py-2" style={{ minHeight: PREVIEW_HEIGHT + 16 }}>
                    <LabelFace size={size} elements={template.elements} row={PLACEHOLDER_ROW} scale={scale} />
                  </span>
                  <span className="text-small font-bold">{template.name}</span>
                  <span className="lf-mono text-caption text-muted-foreground">
                    {tidyMm(template.label_width_mm)} × {tidyMm(template.label_height_mm)} mm · {countOf(template.elements.length, "element")} · v{template.version}
                  </span>
                  </span>
                </button>
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  {isOpen && <Badge tone="info">Open</Badge>}
                  {isOpen && hasUnsavedChanges && <Badge tone="warn">Unsaved</Badge>}
                  {template.built_in_key && <Badge>Built in</Badge>}
                  {canEdit && (
                    <span className="ml-auto flex gap-0.5">
                      <Button size="small" variant="ghost" aria-label={`Duplicate ${template.name}`} onClick={() => onDuplicate(template.id)}><Copy aria-hidden className="h-3.5 w-3.5" /></Button>
                      <Button
                        size="small"
                        variant="ghost"
                        aria-label={`Delete ${template.name}`}
                        disabled={!!template.built_in_key || templates.length <= 1}
                        title={template.built_in_key ? "Built-in templates can't be deleted. Duplicate it to make your own." : templates.length <= 1 ? "At least one template is required." : undefined}
                        onClick={() => onDelete(template.id)}
                      >
                        <Trash2 aria-hidden className="h-3.5 w-3.5" />
                      </Button>
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
