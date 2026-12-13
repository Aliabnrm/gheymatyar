import type { ReactNode } from "react";

interface AuthPageFrameProps {
  children: ReactNode;
  busy?: boolean;
}

export function AuthPageFrame({ children, busy }: AuthPageFrameProps) {
  return (
    <main
      aria-busy={busy || undefined}
      className="flex min-h-screen items-start justify-center bg-background px-4 py-10 sm:pt-24"
    >
      {children}
    </main>
  );
}
