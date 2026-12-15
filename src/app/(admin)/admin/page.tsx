import Link from "next/link";
import { requireAdmin } from "@/lib/auth/guards";
import { getOverviewStats } from "@/lib/admin-data";
import { cardClass, mutedClass, PageHeading } from "@/components/ui";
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
          <li key={t.label} className={cardClass}>
            <p className={mutedClass}>{t.label}</p>
            <p className="mt-1 text-3xl font-semibold" data-testid={t.id}>
              {t.value}
            </p>
            <Link href={t.href} className="mt-2 inline-block text-sm underline">
              Open {t.label.toLowerCase()}
            </Link>
          </li>
        ))}
      </ul>
      <LiveRefresh seconds={30} />
    </>
  );
}
