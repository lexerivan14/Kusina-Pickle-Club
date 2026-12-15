import { Suspense } from "react";
import { AdminNav } from "@/components/admin-nav";
import { AppShell } from "@/components/app-shell";
import { requireAdmin } from "@/lib/auth/guards";

async function AdminShell({ children }: { children: React.ReactNode }) {
  const { email, role } = await requireAdmin();
  return (
    <AppShell email={email} role={role} wide>
      <AdminNav />
      {children}
    </AppShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
