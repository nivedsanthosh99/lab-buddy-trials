import { Barcode, Minus, QrCode, ScanLine, Type } from "lucide-react";

import type { ReactNode } from "react";

import type { LabelElement, LabelElementKind } from "@/api/types";

type ElementPaletteProps = {
  fields: Record<string, string>;
  elements: LabelElement[];
  onAdd: (kind: LabelElementKind, field?: string) => void;
  disabled: boolean;
};

const CODES: { kind: LabelElementKind; label: string; icon: typeof QrCode }[] = [
  { kind: "qr", label: "QR code", icon: QrCode },
  { kind: "datamatrix", label: "Data Matrix (2D reader)", icon: ScanLine },
  { kind: "barcode", label: "Barcode (reader)", icon: Barcode },
];

/** "Place on label": data fields, codes and plain text. Fields already used are dimmed with a count. */
export function ElementPalette({ fields, elements, onAdd, disabled }: ElementPaletteProps) {
  const usedCount = (kind: LabelElementKind, field?: string) => elements.filter((element) => element.kind === kind && (!field || element.field === field)).length;
  return (
    <section aria-label="Place on label" className="flex flex-col gap-3">
      <p className="text-caption font-bold uppercase tracking-wider text-muted-foreground">Place on label</p>
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(fields).map(([fieldKey, label]) => (
          <PaletteButton key={fieldKey} label={label} count={usedCount("field", fieldKey)} disabled={disabled} onClick={() => onAdd("field", fieldKey)} />
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {CODES.map((code) => (
          <PaletteButton key={code.kind} label={code.label} icon={<code.icon aria-hidden className="h-3.5 w-3.5" />} count={usedCount(code.kind)} disabled={disabled} onClick={() => onAdd(code.kind)} />
        ))}
        <PaletteButton label="Text" icon={<Type aria-hidden className="h-3.5 w-3.5" />} count={usedCount("text")} disabled={disabled} onClick={() => onAdd("text")} />
        <PaletteButton label="Divider" icon={<Minus aria-hidden className="h-3.5 w-3.5" />} count={usedCount("divider")} disabled={disabled} onClick={() => onAdd("divider")} />
      </div>
    </section>
  );
}

function PaletteButton({ label, icon, count, disabled, onClick }: { label: string; icon?: ReactNode; count: number; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-sm border px-2 text-small disabled:cursor-not-allowed disabled:opacity-50 ${count ? "border-border bg-muted text-muted-foreground" : "border-dashed border-input hover:bg-muted"}`}
    >
      {icon}
      {label}
      {count > 0 && <span className="lf-mono rounded-full bg-border px-1.5 text-caption">{count}</span>}
    </button>
  );
}
