import { Link } from "react-router";

/** A big mono number with a label above and a short line below; the whole card is a link. */
export function StatCard({ label, value, detail, to, detailTone }: { label: string; value: string; detail?: string; to: string; detailTone?: "good" | "warn" }) {
  const detailColour = detailTone === "good" ? "var(--lf-success-text)" : detailTone === "warn" ? "var(--lf-warning-text)" : "var(--lf-muted)";
  return (
    <Link to={to} className="lf-card !gap-1 transition-[transform,box-shadow] duration-[120ms] hover:-translate-y-0.5 hover:shadow-[var(--lf-shadow-md)]">
      <span className="text-caption font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="lf-mono text-[30px] font-medium leading-tight text-foreground">{value}</span>
      {detail && <span className="text-small" style={{ color: detailColour }}>{detail}</span>}
    </Link>
  );
}
