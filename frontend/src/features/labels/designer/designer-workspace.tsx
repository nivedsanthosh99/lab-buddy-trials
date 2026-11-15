import { Copy, Redo2, Trash2, Undo2 } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import type { LabelElement, LabelElementKind, LabelSampleRow, LabelStock, LabelTemplate } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { DesignCanvas } from "./design-canvas";
import { ElementPalette } from "./element-palette";
import { clampToLabel, labelSizeOf, tidyMm } from "./geometry";
import { elementName, Inspector } from "./inspector";
import { blockingElement, overlappingPairs, placeInFreeSpace } from "./overlap";
import { PrinterPicker } from "./printer-picker";
import { makeElement, newElementId } from "./new-elements";
import { StockPicker } from "./stock-picker";
import type { StockFields } from "./stock-settings";
import { useDesignerKeys } from "./use-designer-keys";
import type { useDesignHistory } from "./use-design-history";

const ZOOMS = [1.2, 1.6, 2.2, 3, 4, 6];
const DEFAULT_CANVAS_WIDTH = 560;
// The desk's padding and the ruler down the side take this much of its width.
const DESK_PADDING_AND_RULER_PX = 80;

/** The largest zoom that still fits the label in the space there is, so small caps don't open tiny. */
function fittingZoom(labelWidthPx: number, availableWidthPx: number) {
  return [...ZOOMS].reverse().find((level) => labelWidthPx * level <= availableWidthPx) ?? ZOOMS[0]!;
}

/** The width of the desk the label sits on, kept up to date as the window changes. */
function useDeskWidth() {
  const desk = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(DEFAULT_CANVAS_WIDTH);
  useEffect(() => {
    const element = desk.current;
    if (!element) return;
    const update = () => setWidth(Math.max(200, element.clientWidth - DESK_PADDING_AND_RULER_PX));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { desk, width };
}

type DesignerWorkspaceProps = {
  template: LabelTemplate;
  history: ReturnType<typeof useDesignHistory>;
  stocks: LabelStock[];
  fields: Record<string, string>;
  codeValues: Record<string, string>;
  sampleRows: LabelSampleRow[];
  readOnly: boolean;
  /** Size, shape, page layout and printer: everything about the template but its elements. */
  onChangeSettings: (changes: Partial<LabelTemplate>) => void;
  /** The Save button, kept in the toolbar right above the canvas. */
  saveButton?: ReactNode;
};

/** The middle and right panels: stock, canvas, palette and inspector for one template. */
export function DesignerWorkspace({ template, history, stocks, fields, codeValues, sampleRows, readOnly, onChangeSettings, saveButton }: DesignerWorkspaceProps) {
  const size = labelSizeOf(template);
  const { desk, width: deskWidth } = useDeskWidth();
  const [zoom, setZoom] = useState(() => fittingZoom(size.widthPx, DEFAULT_CANVAS_WIDTH));
  // A new label size, or a resized window, gets a fitting zoom again: a small label
  // doesn't sit tiny in a big empty area, and a big one isn't cut off.
  useEffect(() => setZoom(fittingZoom(size.widthPx, deskWidth)), [size.widthPx, deskWidth]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rowIndex, setRowIndex] = useState(0);
  const { elements } = history;
  const selected = elements.find((element) => element.id === selectedId) ?? null;
  const row = sampleRows[rowIndex] ?? sampleRows[0];

  // Why the last change was refused (elements never overlap), shown under the label.
  const [layoutNote, setLayoutNote] = useState<string | null>(null);
  const overlapping = overlappingPairs(elements);

  const updateSelected = (changes: Partial<LabelElement>) => {
    if (!selected || readOnly) return;
    const updated = clampToLabel({ ...selected, ...changes }, size);
    const blocker = blockingElement(updated, elements);
    // Moving out of an existing overlap is always allowed; moving into one isn't.
    if (blocker && !blockingElement(selected, elements)) {
      setLayoutNote(`That would overlap the ${elementName(blocker, fields)}. Move or shrink one of them first.`);
      return;
    }
    setLayoutNote(null);
    history.change(elements.map((element) => (element.id === selected.id ? updated : element)));
  };
  const placeNew = (element: LabelElement) => {
    const placed = placeInFreeSpace(element, elements, size);
    if (!placed) {
      setLayoutNote("There's no free space on the label for that. Make room by shrinking or deleting something.");
      return;
    }
    setLayoutNote(null);
    history.change([...elements, placed]);
    setSelectedId(placed.id);
  };
  const add = (kind: LabelElementKind, field?: string) => placeNew(makeElement(kind, size, elements, field));
  const duplicate = () => {
    if (!selected || readOnly) return;
    placeNew({ ...selected, id: newElementId(), x: selected.x, y: selected.y + selected.height });
  };
  const remove = () => { if (selected && !readOnly) { history.change(elements.filter((element) => element.id !== selected.id)); setSelectedId(null); } };
  const restack = (direction: 1 | -1) => {
    if (!selected) return;
    const position = elements.indexOf(selected);
    const target = Math.min(elements.length - 1, Math.max(0, position + direction));
    const reordered = [...elements];
    reordered.splice(position, 1);
    reordered.splice(target, 0, selected);
    history.change(reordered);
  };

  const keys = useMemo(
    () => ({
      onNudge: (deltaX: number, deltaY: number) => updateSelected({ x: (selected?.x ?? 0) + deltaX, y: (selected?.y ?? 0) + deltaY }),
      onDelete: remove,
      onUndo: history.undo,
      onRedo: history.redo,
      onPreviousRow: () => setRowIndex((index) => Math.max(0, index - 1)),
      onNextRow: () => setRowIndex((index) => Math.min(sampleRows.length - 1, index + 1)),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, elements, history.undo, history.redo, sampleRows.length, readOnly],
  );
  useDesignerKeys(keys);

  return (
    // Wide screens: canvas on the left, label size and settings beside it.
    // Narrower: label size first (the first thing to choose), then canvas, then settings.
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_272px] xl:grid-rows-[auto_1fr]">
      <Card className="min-w-0 !gap-4 xl:col-start-1 xl:row-span-2 xl:row-start-1">
        {/* Stays in view while scrolling: save, undo and zoom are always at hand. */}
        <div className="sticky top-[var(--header-height,4rem)] z-10 -mx-2 -mt-2 flex flex-wrap items-center justify-between gap-3 rounded-md bg-card px-2 py-2">
          <div role="radiogroup" aria-label="Zoom" className="flex gap-1">
            {ZOOMS.map((level) => (
              <button key={level} type="button" role="radio" aria-checked={zoom === level} onClick={() => setZoom(level)} className={`lf-mono rounded-sm px-2 py-1 text-caption ${zoom === level ? "bg-muted font-bold text-primary" : "text-muted-foreground hover:bg-muted"}`}>
                {Math.round(level * 100)} %
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-small">
            <span>Preview with</span>
            <Button size="small" aria-label="Previous sample" disabled={rowIndex === 0} onClick={() => setRowIndex(rowIndex - 1)}>‹</Button>
            <span className="lf-mono">row {rowIndex + 1} of {sampleRows.length}</span>
            <Button size="small" aria-label="Next sample" disabled={rowIndex >= sampleRows.length - 1} onClick={() => setRowIndex(rowIndex + 1)}>›</Button>
          </div>
          <div className="flex gap-1">
            <Button size="small" onClick={history.undo} disabled={!history.canUndo || readOnly}><Undo2 aria-hidden className="h-3.5 w-3.5" /> Undo</Button>
            <Button size="small" onClick={history.redo} disabled={!history.canRedo || readOnly}><Redo2 aria-hidden className="h-3.5 w-3.5" /> Redo</Button>
            {saveButton}
          </div>
        </div>

        <div ref={desk} data-tour="designer-canvas" className="overflow-auto rounded-md bg-muted p-6">
          {elements.length === 0 && <p className="mb-3 text-small text-muted-foreground">Add fields from “Place on label” to begin.</p>}
          <DesignCanvas
            size={size}
            elements={elements}
            row={row!}
            zoom={zoom}
            overlappingIds={new Set(overlapping.flat().map((element) => element.id))}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onBeginChange={readOnly ? () => undefined : history.beginChange}
            onLiveChange={readOnly ? () => undefined : history.changeWithoutHistory}
          />
          <p className="lf-mono mt-3 text-caption text-muted-foreground">
            {tidyMm(template.label_width_mm)} × {tidyMm(template.label_height_mm)} mm{size.printableWidthPx ? ` · printable ${tidyMm(template.printable_width_mm ?? 0)} mm; the hatched part is the clear tail that wraps over the print` : ""} · dashed line = 1 mm safe margin
          </p>
        </div>

        {overlapping.length > 0 && (
          <p role="alert" className="rounded-md px-3 py-2 text-small" style={{ background: "var(--lf-danger-bg)", color: "var(--lf-danger-text)" }}>
            ⚠ {overlapping.map(([first, second]) => `the ${elementName(first, fields)} and the ${elementName(second, fields)}`).join("; ")} overlap
            (outlined in red). Move one apart: a label with overlapping elements can't be saved.
          </p>
        )}
        {layoutNote && <p role="status" className="rounded-md px-3 py-2 text-small" style={{ background: "var(--lf-warning-bg)", color: "var(--lf-warning-text)" }}>{layoutNote}</p>}
        {selected && !readOnly ? (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-[var(--lf-primary)] bg-card px-3 py-2 text-small" role="toolbar" aria-label="Selected element">
            <span className="min-w-0 flex-1 truncate"><span className="text-muted-foreground">Selected:</span> <strong>{elementName(selected, fields)}</strong></span>
            <Button size="small" onClick={duplicate}><Copy aria-hidden className="h-3.5 w-3.5" /> Duplicate</Button>
            <Button size="small" variant="danger" onClick={remove}><Trash2 aria-hidden className="h-3.5 w-3.5" /> Delete</Button>
            <span className="lf-mono text-caption text-muted-foreground">or press Delete</span>
          </div>
        ) : (
          <MergeFieldStrip elements={elements} row={row!} fields={fields} />
        )}
        <div data-tour="designer-palette"><ElementPalette fields={fields} elements={elements} onAdd={add} disabled={readOnly} /></div>
      </Card>

      <Card className="order-first self-start xl:order-none xl:col-start-2 xl:row-start-1" data-tour="designer-size">
        <StockPicker template={template} elements={elements} stocks={stocks} disabled={readOnly} onChangeStock={(stockFields: StockFields, keptElements) => { onChangeSettings(stockFields); history.change(keptElements); }} />
        <PrinterPicker printerDpi={template.printer_dpi} disabled={readOnly} onChange={(printerDpi) => onChangeSettings({ printer_dpi: printerDpi })} />
      </Card>
      <Card className="self-start xl:col-start-2 xl:row-start-2" data-tour="designer-inspector">
          <Inspector
            element={selected}
            size={size}
            fields={fields}
            codeValues={codeValues}
            sampleCodeValues={row?.code_values}
            printerDpi={template.printer_dpi}
            readOnly={readOnly}
            onChange={updateSelected}
            onDuplicate={duplicate}
            onDelete={remove}
            onBringForward={() => restack(1)}
            onSendBack={() => restack(-1)}
          />
      </Card>
    </div>
  );
}

/** What each data field will print for the sample row, e.g. name → "pLenti-GFP a7". */
function MergeFieldStrip({ elements, row, fields }: { elements: LabelElement[]; row: LabelSampleRow; fields: Record<string, string> }) {
  const boundFields = [...new Set(elements.filter((element) => element.kind === "field").map((element) => element.field!))];
  if (boundFields.length === 0) return null;
  return (
    <p className="lf-mono flex flex-wrap gap-x-4 gap-y-1 border-y border-border py-2 text-caption text-muted-foreground">
      {boundFields.map((fieldKey) => (
        <span key={fieldKey}>{(fields[fieldKey] ?? fieldKey).toLowerCase()} → <span className="text-foreground">“{row.values[fieldKey] || "—"}”</span></span>
      ))}
    </p>
  );
}
