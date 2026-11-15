/**
 * How full something is (Stagewise fill bar). Renders only when a capacity is
 * known; otherwise a plain count, so the app never invents precision.
 */
export function FillBar({ used, capacity, countWhenUnknown }: { used: number | null; capacity: number | null; countWhenUnknown?: string }) {
  if (!capacity || used === null) {
    return countWhenUnknown ? <span className="lf-mono text-small text-muted-foreground">{countWhenUnknown}</span> : null;
  }
  const share = Math.min(1, used / capacity);
  const colour = share > 0.9 ? "var(--lf-danger)" : share >= 0.7 ? "var(--lf-warning)" : "var(--lf-success)";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1 flex-1 overflow-hidden rounded-sm bg-muted" role="meter" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={used} aria-label={`${used} of ${capacity} used`}>
        <div className="h-full rounded-sm" style={{ width: `${share * 100}%`, background: colour }} />
      </div>
      <span className="lf-mono text-caption text-muted-foreground">{used}/{capacity}</span>
    </div>
  );
}
