import { ActionForm } from "@/components/action-form";
import { cancelBooking } from "@/actions/bookings";
import { cardClass, mutedClass, StatusBadge } from "@/components/ui";
import { formatManila, formatPeso, manilaTime } from "@/lib/time";
import type { BookingRow } from "@/lib/types";

export function BookingItem({ booking, now }: { booking: BookingRow; now: Date }) {
  const start = new Date(booking.start_time);
  const cancellable = ["pending", "approved"].includes(booking.status) && start > now;
  return (
    <li data-testid="booking-row" data-status={booking.status} className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
      <div>
        <p className="font-medium">{booking.courts?.name ?? "Court"}</p>
        <p className={mutedClass}>
          {formatManila(start, { dateStyle: "medium", timeStyle: "short" })} – {manilaTime(new Date(booking.end_time))} ·{" "}
          {formatPeso(booking.total_amount)}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <StatusBadge status={booking.status} />
        {cancellable && (
          <ActionForm action={cancelBooking} fields={{ id: booking.id }} label="Cancel booking" variant="ghost" className="flex items-center gap-2" />
        )}
      </div>
    </li>
  );
}
