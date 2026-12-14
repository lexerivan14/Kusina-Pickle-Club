import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { listMyBookings, listMyEntries } from "@/lib/data";
import { formatManila } from "@/lib/time";
import { BookingItem } from "@/components/booking-row";
import { LiveRefresh } from "@/components/live-refresh";
import { cardClass, mutedClass, PageHeading } from "@/components/ui";

async function Upcoming() {
  const { id, supabase } = await requireUser();
  const now = new Date();
  const [bookings, entries] = await Promise.all([listMyBookings(supabase, id), listMyEntries(supabase, id)]);
  const upcomingBookings = bookings
    .filter((b) => b.status !== "cancelled" && new Date(b.end_time) > now)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const upcomingEntries = entries.filter((e) => e.open_plays && new Date(e.open_plays.end_time) > now);

  return (
    <div className="flex flex-col gap-8">
      <section aria-label="Court bookings">
        <h2 className="mb-2 font-medium">Court bookings</h2>
        {upcomingBookings.length === 0 ? (
          <p className={mutedClass}>
            No upcoming bookings.{" "}
            <Link href="/venues" className="underline">
              Book a court
            </Link>
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {upcomingBookings.map((b) => (
              <BookingItem key={b.id} booking={b} now={now} />
            ))}
          </ul>
        )}
      </section>
      <section aria-label="Open Play">
        <h2 className="mb-2 font-medium">Open Play</h2>
        {upcomingEntries.length === 0 ? (
          <p className={mutedClass}>
            Not signed up for anything.{" "}
            <Link href="/open-play" className="underline">
              Find a session
            </Link>
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {upcomingEntries.map((e) => (
              <li key={e.id} className={cardClass}>
                <Link href={`/open-play/${e.open_plays!.id}`} className="font-medium underline">
                  {e.open_plays!.title}
                </Link>
                <p className={mutedClass}>
                  {formatManila(new Date(e.open_plays!.start_time))} · {e.open_plays!.courts?.name} · {e.slots_reserved} slot
                  {e.slots_reserved > 1 ? "s" : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <LiveRefresh seconds={15} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <>
      <PageHeading title="Dashboard">Your upcoming games and their status.</PageHeading>
      <Suspense fallback={<p className={mutedClass}>Loading…</p>}>
        <Upcoming />
      </Suspense>
    </>
  );
}
