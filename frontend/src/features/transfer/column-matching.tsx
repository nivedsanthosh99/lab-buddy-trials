import { Select } from "@/components/ui/input";

type ColumnMatchingProps = {
  headers: string[];
  sampleRows: string[][];
  targets: Record<string, string>;
  mapping: Record<string, string>;
  onChange: (mapping: Record<string, string>) => void;
};

/** For each spreadsheet column, choose what it means (or "ignore"). */
export function ColumnMatching({ headers, sampleRows, targets, mapping, onChange }: ColumnMatchingProps) {
  const chooseTarget = (columnIndex: number, target: string) => {
    const nextMapping = Object.fromEntries(Object.entries(mapping).filter(([index, existingTarget]) => index !== String(columnIndex) && existingTarget !== target));
    if (target) nextMapping[String(columnIndex)] = target;
    onChange(nextMapping);
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-small">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="p-2">Column in your file</th>
            <th className="p-2">Means</th>
            <th className="p-2">First rows</th>
          </tr>
        </thead>
        <tbody>
          {headers.map((header, columnIndex) => (
            <tr key={columnIndex} className="border-b border-border">
              <td className="p-2 font-semibold">{header}</td>
              <td className="p-2">
                <Select aria-label={`What “${header}” means`} value={mapping[String(columnIndex)] ?? ""} onChange={(event) => chooseTarget(columnIndex, event.target.value)}>
                  <option value="">Ignore this column</option>
                  {Object.entries(targets).map(([target, label]) => <option key={target} value={target}>{label}</option>)}
                </Select>
              </td>
              <td className="p-2 text-muted-foreground">{sampleRows.slice(0, 3).map((row) => row[columnIndex]).filter(Boolean).join(" · ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
