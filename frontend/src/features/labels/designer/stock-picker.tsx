import { useState, type FormEvent } from "react";

import type { LabelElement, LabelShape, LabelStock, LabelTemplate } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";

import { elementsOutside, labelSizeOf, scaleElements } from "./geometry";
import { customStockSettings, stockSettings, type StockFields } from "./stock-settings";

type StockPickerProps = {
  template: LabelTemplate;
  elements: LabelElement[];
  stocks: LabelStock[];
  disabled: boolean;
  onChangeStock: (fields: StockFields, elements: LabelElement[]) => void;
};

/** Label stock, grouped by vessel, with a custom size for anything else. */
export function StockPicker({ template, elements, stocks, disabled, onChangeStock }: StockPickerProps) {
  const [pending, setPending] = useState<StockFields | null>(null);
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const groups = [...new Set(stocks.map((stock) => stock.group))];
  const current = stocks.find((stock) => stock.key === template.stock_key);

  const choose = (fields: StockFields) => {
    const outside = elementsOutside(elements, labelSizeOf(fields));
    if (outside.length === 0) onChangeStock(fields, elements);
    else setPending(fields);
  };

  const orphaned = pending ? elementsOutside(elements, labelSizeOf(pending)) : [];
  return (
    <section aria-label="Label stock" className="flex flex-col gap-2">
      <p className="text-caption font-bold uppercase tracking-wider text-muted-foreground">Label stock</p>
      <Select
        aria-label="Label stock"
        disabled={disabled}
        value={template.stock_key || "custom"}
        onChange={(event) => {
          if (event.target.value === "custom") setIsCustomOpen(true);
          else choose(stockSettings(stocks.find((stock) => stock.key === event.target.value)!));
        }}
      >
        {groups.map((group) => (
          <optgroup key={group} label={group}>
            {stocks.filter((stock) => stock.group === group).map((stock) => (
              <option key={stock.key} value={stock.key}>{stock.name} · {stock.width_mm}×{stock.height_mm} mm</option>
            ))}
          </optgroup>
        ))}
        <option value="custom">{template.stock_key ? "Custom size…" : `Custom · ${Number(template.label_width_mm)}×${Number(template.label_height_mm)} mm`}</option>
      </Select>
      {current?.note && <p className="text-caption text-muted-foreground">{current.note}</p>}
      <p className="text-caption text-muted-foreground">
        Sizes are typical; check them against the stock you bought.{" "}
        <button type="button" className="text-primary underline" disabled={disabled} onClick={() => setIsCustomOpen(true)}>Use a custom size</button>
      </p>

      <CustomStockDialog open={isCustomOpen} onOpenChange={setIsCustomOpen} onCreate={(fields) => { setIsCustomOpen(false); choose(fields); }} />

      {pending && (
        <Dialog open onOpenChange={() => setPending(null)} title="Some elements won't fit" description={`${orphaned.length} of ${elements.length} elements fall outside the new label.`}>
          <ul className="mb-4 list-disc pl-5 text-small">
            {orphaned.map((element) => <li key={element.id}>{element.field ?? element.text ?? element.kind}</li>)}
          </ul>
          <div className="flex flex-col gap-2">
            <Button variant="primary" onClick={() => { onChangeStock(pending, scaleElements(elements, labelSizeOf(template), labelSizeOf(pending))); setPending(null); }}>
              Scale everything to fit
            </Button>
            <Button onClick={() => { onChangeStock(pending, elements); setPending(null); }}>Keep positions (I'll move them)</Button>
            <Button variant="ghost" onClick={() => setPending(null)}>Cancel</Button>
          </div>
        </Dialog>
      )}
    </section>
  );
}

function CustomStockDialog({ open, onOpenChange, onCreate }: { open: boolean; onOpenChange: (open: boolean) => void; onCreate: (fields: StockFields) => void }) {
  const [width, setWidth] = useState("35");
  const [height, setHeight] = useState("13");
  const [shape, setShape] = useState<LabelShape>("rect");
  const [printable, setPrintable] = useState("21");
  const widthMm = Number(width);
  const heightMm = Number(height);
  const problem =
    !(widthMm >= 3 && heightMm >= 3) ? "Width and height must be at least 3 mm."
    : shape === "wrap" && !(Number(printable) > 0 && Number(printable) < widthMm) ? "The printable part must be shorter than the whole label."
    : null;
  const warning = Math.min(widthMm, heightMm) < 6 ? "Very small. Barcodes may not scan reliably below 8 mm." : Math.max(widthMm, heightMm) / Math.min(widthMm, heightMm) > 12 ? "Unusually long. Check your printer's maximum length." : null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!problem) onCreate(customStockSettings(widthMm, heightMm, shape, shape === "wrap" ? Number(printable) : null));
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Custom label size" description="Measure the label you have. Printing is one label per page, for label printers.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Width (mm)"><Input inputMode="decimal" className="lf-mono" value={width} onChange={(event) => setWidth(event.target.value)} /></Field>
          <Field label="Height (mm)"><Input inputMode="decimal" className="lf-mono" value={height} onChange={(event) => setHeight(event.target.value)} /></Field>
        </div>
        <Field label="Shape">
          <Select value={shape} onChange={(event) => setShape(event.target.value as LabelShape)}>
            <option value="rect">Rectangle</option>
            <option value="rounded">Rounded corners</option>
            <option value="circle">Circle (tube cap)</option>
            <option value="wrap">Cryo wrap (with a clear tail)</option>
          </Select>
        </Field>
        {shape === "wrap" && (
          <Field label="Printable part (mm)" hint="The rest is the clear tail that wraps over the print.">
            <Input inputMode="decimal" className="lf-mono" value={printable} onChange={(event) => setPrintable(event.target.value)} />
          </Field>
        )}
        {problem && <p className="text-small text-danger-text">⚠ {problem}</p>}
        {!problem && warning && <p className="text-small text-warning-text">{warning}</p>}
        <Button type="submit" variant="primary" disabled={!!problem}>Use this size</Button>
      </form>
    </Dialog>
  );
}
