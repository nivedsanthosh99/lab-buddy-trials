import { Select } from "@/components/ui/input";

const PRINTER_RESOLUTIONS = [
  { dpi: 203, name: "203 dpi — most thermal label printers (Zebra, Dymo)" },
  { dpi: 300, name: "300 dpi — Brother QL / Zebra 300, most office laser printers" },
  { dpi: 600, name: "600 dpi — laser printers on their best setting" },
];

/**
 * The printer's resolution. Codes are drawn so every square is a whole number
 * of printer dots: that's what keeps a tiny code sharp enough to scan.
 */
export function PrinterPicker({ printerDpi, disabled, onChange }: { printerDpi: number; disabled: boolean; onChange: (printerDpi: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-small">
      <span className="text-caption font-bold uppercase tracking-wider text-muted-foreground">Printer</span>
      <Select value={printerDpi} disabled={disabled} onChange={(event) => onChange(Number(event.target.value))}>
        {PRINTER_RESOLUTIONS.map((resolution) => <option key={resolution.dpi} value={resolution.dpi}>{resolution.name}</option>)}
      </Select>
      <span className="text-caption text-muted-foreground">Check the printer's specification sheet; codes are fitted to its dots.</span>
    </label>
  );
}
