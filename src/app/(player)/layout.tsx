import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth/guards";

async function PlayerShell({ children }: { children: React.ReactNode }) {
  const { email, role } = await requireUser();
  return (
    <AppShell email={email} role={role}>
      {children}
    </AppShell>
  );
}

export default function PlayerLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <PlayerShell>{children}</PlayerShell>
    </Suspense>
  );
}
