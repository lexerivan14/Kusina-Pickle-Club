import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { listMyBookings } from "@/lib/data";
import { BookingItem } from "@/components/booking-row";
import { LiveRefresh } from "@/components/live-refresh";
import { mutedClass, PageHeading } from "@/components/ui";

async function Bookings() {
  const { id, supabase } = await requireUser();
  const bookings = await listMyBookings(supabase, id);
  const now = new Date();
  return (
    <>
      {bookings.length === 0 ? (
        <p className={mutedClass}>
          No bookings yet.{" "}
          <Link href="/venues" className="underline">
            Book a court
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {bookings.map((b) => (
            <BookingItem key={b.id} booking={b} now={now} />
          ))}
        </ul>
      )}
      <LiveRefresh seconds={15} />
    </>
  );
}

export default function BookingsPage() {
  return (
    <>
      <PageHeading title="Bookings">New bookings stay pending until the club confirms them.</PageHeading>
      <Suspense fallback={<p className={mutedClass}>Loading…</p>}>
        <Bookings />
      </Suspense>
    </>
  );
}
