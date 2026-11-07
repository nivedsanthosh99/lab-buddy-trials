import { AlignCenter, AlignLeft, AlignRight, ArrowDownToLine, ArrowUpToLine, Copy, Trash2 } from "lucide-react";

import type { ReactNode } from "react";

import type { LabelElement } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { cn } from "@/lib/cn";

import { CodeSizeAdvice } from "./code-size-advice";
import { elementWarnings, formatMm, type LabelSize } from "./geometry";

type InspectorProps = {
  element: LabelElement | null;
  size: LabelSize;
  fields: Record<string, string>;
  codeValues: Record<string, string>;
  /** The code values of the item shown in the preview, for the size advice. */
  sampleCodeValues?: Record<string, string>;
  printerDpi: number;
  readOnly: boolean;
  onChange: (changes: Partial<LabelElement>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onBringForward: () => void;
  onSendBack: () => void;
};

const KIND_NAMES = { field: "Data field", text: "Text", qr: "QR code", datamatrix: "Data Matrix", barcode: "Barcode", divider: "Divider" };

/** Settings for the selected element. Geometry can be typed for exact positions. */
export function Inspector({ element, size, fields, codeValues, sampleCodeValues, printerDpi, readOnly, onChange, onDuplicate, onDelete, onBringForward, onSendBack }: InspectorProps) {
  if (!element) return <p className="text-small text-muted-foreground">Click an element on the label to edit it.</p>;
  const hasText = element.kind === "field" || element.kind === "text";
  const isCode = element.kind === "qr" || element.kind === "datamatrix" || element.kind === "barcode";
  const warnings = elementWarnings(element, size);
  const number = (key: "x" | "y" | "width" | "height") => (event: { target: { value: string } }) => onChange({ [key]: Number(event.target.value) || 0 });

  return (
    <fieldset disabled={readOnly} className="flex flex-col gap-4 text-small">
      <legend className="mb-2 font-bold">{elementName(element, fields)}</legend>
      {/* First in the panel, so they're never below the fold. */}
      <div className="flex flex-wrap gap-1.5">
        <Button size="small" onClick={onDuplicate}><Copy aria-hidden className="h-3.5 w-3.5" /> Duplicate</Button>
        <Button size="small" onClick={onBringForward} aria-label="Bring forward" title="Bring forward"><ArrowUpToLine aria-hidden className="h-3.5 w-3.5" /></Button>
        <Button size="small" onClick={onSendBack} aria-label="Send back" title="Send back"><ArrowDownToLine aria-hidden className="h-3.5 w-3.5" /></Button>
        <Button size="small" variant="danger" onClick={onDelete} title="Delete (Delete key)"><Trash2 aria-hidden className="h-3.5 w-3.5" /> Delete</Button>
      </div>

      {element.kind === "field" && (
        <label className="grid gap-1">Shows
          <Select value={element.field} onChange={(event) => onChange({ field: event.target.value })}>
            {Object.entries(fields).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Select>
        </label>
      )}
      {element.kind === "text" && (
        <label className="grid gap-1">Text
          <Input value={element.text ?? ""} maxLength={200} onChange={(event) => onChange({ text: event.target.value })} />
        </label>
      )}
      {isCode && (
        <>
          <label className="grid gap-1">Code type
            <Select value={element.kind} onChange={(event) => onChange(switchCodeKind(element, event.target.value as CodeKind))}>
              <option value="qr">QR code (any phone camera reads it)</option>
              <option value="datamatrix">Data Matrix (needs a 2D reader or LabFetch's scanner)</option>
              <option value="barcode">Barcode, Code 128 (needs a barcode reader)</option>
            </Select>
          </label>
          <label className="grid gap-1">Encodes
            <Select value={element.code_value} onChange={(event) => onChange({ code_value: event.target.value as LabelElement["code_value"] })}>
              {Object.entries(codeValues).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </Select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 accent-[var(--lf-primary)]" checked={!!element.show_code_text} onChange={(event) => onChange({ show_code_text: event.target.checked })} />
            Print the ID under the code
          </label>
          <CodeSizeAdvice element={element} printerDpi={printerDpi} value={sampleCodeValues?.[element.code_value ?? (element.kind === "qr" ? "link" : "short_id")] ?? ""} />
        </>
      )}

      {(hasText || element.show_code_text) && (
        <div className="grid gap-2">
          <div className="flex items-center gap-2">
            <span className="w-16">Size</span>
            <Button size="small" aria-label="Smaller text" onClick={() => onChange({ font_size: Math.max(3, (element.font_size ?? 7) - 0.5) })}>−</Button>
            <span className="lf-mono w-14 text-center">{(element.font_size ?? 7).toFixed(1)} pt</span>
            <Button size="small" aria-label="Larger text" onClick={() => onChange({ font_size: Math.min(72, (element.font_size ?? 7) + 0.5) })}>+</Button>
          </div>
          {hasText && (
            <div className="flex flex-wrap gap-1">
              <ToggleButton label="Bold" pressed={!!element.bold} onClick={() => onChange({ bold: !element.bold })}><strong>B</strong></ToggleButton>
              <ToggleButton label="Monospace" pressed={!!element.mono} onClick={() => onChange({ mono: !element.mono })}><span className="lf-mono">M</span></ToggleButton>
              <ToggleButton label="Capitals" pressed={!!element.caps} onClick={() => onChange({ caps: !element.caps })}>CAPS</ToggleButton>
              <span className="mx-1 w-px bg-border" />
              <ToggleButton label="Align left" pressed={element.align === "left"} onClick={() => onChange({ align: "left" })}><AlignLeft aria-hidden className="h-4 w-4" /></ToggleButton>
              <ToggleButton label="Centre" pressed={element.align === "center"} onClick={() => onChange({ align: "center" })}><AlignCenter aria-hidden className="h-4 w-4" /></ToggleButton>
              <ToggleButton label="Align right" pressed={element.align === "right"} onClick={() => onChange({ align: "right" })}><AlignRight aria-hidden className="h-4 w-4" /></ToggleButton>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {(["x", "y", "width", "height"] as const).map((key) => (
          <label key={key} className="grid gap-1">
            <span>{key === "width" ? "Width" : key === "height" ? "Height" : key} <span className="lf-mono text-caption text-muted-foreground">{formatMm(element[key])}</span></span>
            <Input type="number" className="lf-mono" step={1} value={Math.round(element[key] * 10) / 10} onChange={number(key)} aria-label={`${key} in pixels`} />
          </label>
        ))}
      </div>
      <p className="lf-mono text-caption text-muted-foreground">px at 96 dpi · arrow keys move 1 px, Shift + arrow 8 px</p>

      {warnings.map((warning) => (
        <p key={warning} className="rounded-sm px-2 py-1.5 text-caption" style={{ background: "var(--lf-warning-bg)", color: "var(--lf-warning-text)" }}>⚠ {warning}</p>
      ))}

    </fieldset>
  );
}

/** "Name field", "QR code", "Text “Keep frozen”": what people call the element. */
export function elementName(element: LabelElement, fields: Record<string, string>): string {
  if (element.kind === "field") return `${fields[element.field ?? ""] ?? element.field} field`;
  if (element.kind === "text") return element.text ? `Text “${element.text.slice(0, 24)}”` : "Text";
  return KIND_NAMES[element.kind];
}

type CodeKind = "qr" | "datamatrix" | "barcode";

/** QR and Data Matrix are square; a barcode is wide and short. The new code stays inside the old box. */
function switchCodeKind(element: LabelElement, kind: CodeKind): Partial<LabelElement> {
  if (kind === "barcode") {
    return { kind, height: element.kind === "barcode" ? element.height : Math.max(12, Math.round(element.width / 3)) };
  }
  const side = Math.min(element.width, element.height);
  return { kind, width: side, height: side };
}

function ToggleButton({ label, pressed, onClick, children }: { label: string; pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={pressed} onClick={onClick} className={cn("grid h-8 min-w-8 place-items-center rounded-sm border px-2 text-caption", pressed ? "border-primary bg-muted text-primary" : "border-border hover:bg-muted")}>
      {children}
    </button>
  );
}
