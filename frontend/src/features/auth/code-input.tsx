import { Input } from "@/components/ui/input";

/** A 6-digit code box that phones show a number pad for. */
export function CodeInput({ value, onChange, autoFocus = true }: { value: string; onChange: (code: string) => void; autoFocus?: boolean }) {
  return (
    <Input
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9 ]*"
      maxLength={7}
      autoFocus={autoFocus}
      placeholder="123 456"
      className="h-14 text-center font-display text-2xl tracking-[0.3em]"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
