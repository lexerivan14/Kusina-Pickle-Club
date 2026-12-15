import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getOverviewStats } from "@/lib/admin-data";
import { mutedClass, PageHeading } from "@/components/ui";
import { LiveRefresh } from "@/components/live-refresh";

export default async function AdminPage() {
  const { supabase } = await requireAdmin();
  const stats = await getOverviewStats(supabase, new Date().toISOString());
  const tiles = [
    { label: "Pending bookings", value: stats.pending, href: "/admin/bookings", id: "pending-count" },
    { label: "Upcoming approved bookings", value: stats.upcoming, href: "/admin/bookings" },
    { label: "Open Play sessions", value: stats.openPlays, href: "/admin/open-plays" },
    { label: "Unread messages", value: stats.unread, href: "/admin/inbox" },
    { label: "Players", value: stats.players, href: "/admin/players" },
  ];
  return (
    <>
      <PageHeading title="Admin overview">Live counts from the database.</PageHeading>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.label}>
            <Link
              href={t.href}
              className="group flex h-full flex-col justify-between gap-6 rounded-lg border border-border bg-card p-5 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-border-strong"
            >
              <p className={mutedClass}>{t.label}</p>
              <span className="flex items-end justify-between">
                <span className="font-display text-5xl font-medium tabular-nums" data-testid={t.id}>
                  {t.value}
                </span>
                <ArrowRight className="size-5 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <LiveRefresh seconds={30} />
    </>
  );
}
