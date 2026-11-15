import { useState } from "react";

import { Field } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";

export type BoxSize = { rows: number; columns: number };

const COMMON_SIZES: { label: string; size: BoxSize }[] = [
  { label: "9 × 9 (81 tubes)", size: { rows: 9, columns: 9 } },
  { label: "10 × 10 (100 tubes)", size: { rows: 10, columns: 10 } },
  { label: "8 × 12 (96, plate layout)", size: { rows: 8, columns: 12 } },
  { label: "5 × 5 (25 tubes)", size: { rows: 5, columns: 5 } },
];

export function BoxSizePicker({ value, onChange }: { value: BoxSize; onChange: (size: BoxSize) => void }) {
  const commonSizeIndex = COMMON_SIZES.findIndex(({ size }) => size.rows === value.rows && size.columns === value.columns);
  const [wantsCustomSize, setWantsCustomSize] = useState(commonSizeIndex === -1);
  const chosen = wantsCustomSize ? "custom" : String(commonSizeIndex);
  const clamp = (number: number) => Math.min(30, Math.max(1, number || 1));

  return (
    <div className="flex flex-col gap-3">
      <Field label="Box size">
        <Select
          value={chosen}
          onChange={(event) => {
            const picked = event.target.value === "custom" ? undefined : COMMON_SIZES[Number(event.target.value)];
            setWantsCustomSize(!picked);
            if (picked) onChange(picked.size);
          }}
        >
          {COMMON_SIZES.map((option, index) => <option key={option.label} value={index}>{option.label}</option>)}
          <option value="custom">Custom size</option>
        </Select>
      </Field>
      {chosen === "custom" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Rows"><Input type="number" min={1} max={30} value={value.rows} onChange={(event) => onChange({ ...value, rows: clamp(Number(event.target.value)) })} /></Field>
          <Field label="Columns"><Input type="number" min={1} max={30} value={value.columns} onChange={(event) => onChange({ ...value, columns: clamp(Number(event.target.value)) })} /></Field>
        </div>
      )}
    </div>
  );
}
