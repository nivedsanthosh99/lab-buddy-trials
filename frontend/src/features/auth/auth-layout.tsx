import type { ReactNode } from "react";

/** The centred card used by sign-in, setup and invitation pages. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md rounded-card border border-line bg-surface p-6 shadow-sm">
        <p className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-brand">Lab Buddy</p>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
