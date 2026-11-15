/** An item type as a soft pill with its two-letter code (Stagewise). Never colour alone. */

const TYPE_CODES: Record<string, string> = {
  plasmid: "PL",
  cell_line: "CL",
  antibody: "AB",
  oligo: "OL",
  chemical: "CH",
  consumable: "CN",
  sample: "SM",
};

export function typeCode(presetKey: string, name: string) {
  return TYPE_CODES[presetKey] ?? name.slice(0, 2).toUpperCase();
}

export function TypePill({ presetKey, name }: { presetKey: string; name: string | null }) {
  if (!name) return null;
  const colourKey = presetKey in TYPE_CODES ? presetKey : "other";
  return (
    <span
      className="inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm px-2 text-caption font-bold"
      style={{ background: `var(--cat-${colourKey}-tint)`, color: `var(--cat-${colourKey}-ink)` }}
    >
      <span className="lf-mono">{typeCode(presetKey, name)}</span>
      <span className="font-normal">{name}</span>
    </span>
  );
}
