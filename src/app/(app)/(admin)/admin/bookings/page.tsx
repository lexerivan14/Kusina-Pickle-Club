import { requireAdmin } from "@/lib/auth/guards";
import { listAdminBookings } from "@/lib/admin-data";
import { formatManila, formatPeso } from "@/lib/time";
import type { AdminBooking } from "@/lib/types";
import { BookingDecisionForm } from "@/components/booking-decision-form";
import { cardClass, mutedClass, PageHeading, StatusBadge } from "@/components/ui";
import { LiveRefresh } from "@/components/live-refresh";

function Row({ b, decide }: { b: AdminBooking; decide: boolean }) {
  return (
    <li data-testid="admin-booking-row" className={`${cardClass} flex flex-col gap-3 sm:flex-row sm:justify-between`}>
      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {b.courts?.name} · {formatPeso(b.total_amount)} <StatusBadge status={b.status} />
        </p>
        <p className={mutedClass}>
          {formatManila(new Date(b.start_time))} to {formatManila(new Date(b.end_time), { timeStyle: "short" })}
        </p>
        <p className={mutedClass}>
          {b.profiles?.full_name || "Player"} · {b.profiles?.email}
        </p>
        {b.admin_note && <p className="text-sm">Note: {b.admin_note}</p>}
      </div>
      {decide && <BookingDecisionForm bookingId={b.id} />}
    </li>
  );
}

export default async function AdminBookingsPage() {
  const { supabase } = await requireAdmin();
  const { pending, history } = await listAdminBookings(supabase);
  return (
    <>
      <PageHeading title="Bookings">Approve or reject court rentals. Rejecting needs a note the player can read.</PageHeading>
      <h2 className="mb-3 text-xl font-semibold">Pending ({pending.length})</h2>
      {pending.length === 0 ? (
        <p className={mutedClass}>Nothing waiting for a decision.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {pending.map((b) => (
            <Row key={b.id} b={b} decide />
          ))}
        </ul>
      )}
      <h2 className="mb-3 mt-12 text-xl font-semibold">History</h2>
      {history.length === 0 ? (
        <p className={mutedClass}>No decided bookings yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {history.map((b) => (
            <Row key={b.id} b={b} decide={false} />
          ))}
        </ul>
      )}
      <LiveRefresh seconds={30} />
    </>
  );
}
