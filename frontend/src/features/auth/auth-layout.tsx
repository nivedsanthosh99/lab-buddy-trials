import { Logo } from "@labfetch/ui";
import type { ReactNode } from "react";

/** The centred card used by sign-in, setup and invitation pages. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="lf-card w-full max-w-md">
        <div className="mb-6"><Logo variant="lockup" size={36} /></div>
        <h1 className="text-h2">{title}</h1>
        {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
        <div>{children}</div>
      </div>
    </main>
  );
}
