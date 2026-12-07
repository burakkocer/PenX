import type { ReactNode } from "react";

import { t } from "@/i18n";

/**
 * Shared shell for the sign-in and first-run setup pages: a single centered
 * card over a dotted grid with a soft glow, with the PenX wordmark on top.
 */
export function AuthShell({ children }: { readonly children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background p-4 sm:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl"
      />
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="PenX" width={56} height={56} className="dark:invert" />
          <div className="text-3xl font-semibold tracking-tight">
            Pen<span className="text-primary">X</span>
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            {t("Autonomous Penetration Testing Console")}
          </p>
        </div>
        <div className="rounded-2xl border bg-card/80 p-6 shadow-xl backdrop-blur sm:p-8">{children}</div>
      </div>
    </div>
  );
}
