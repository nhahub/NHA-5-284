// filepath: src/components/layout/CenteredCard.tsx
import type { ReactNode } from "react";

// Public pages: a single centered card on the background. No hero, no illustration.
export function CenteredCard({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-8">
      <div className="w-full max-w-[400px] rounded-lg border bg-card p-6 text-card-foreground">{children}</div>
    </main>
  );
}
