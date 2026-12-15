"use client";

import { useActionState } from "react";
import { decideBooking } from "@/actions/admin-bookings";
import type { ActionState } from "@/lib/actions";
import { buttonClass, FormMessage, ghostButtonClass, inputClass } from "@/components/ui";

export function BookingDecisionForm({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(decideBooking, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="bookingId" value={bookingId} />
      <label className="flex flex-col gap-1 text-sm">
        Admin note
        <input name="note" maxLength={500} className={inputClass} placeholder="Required when rejecting" />
      </label>
      <div className="flex gap-2">
        <button type="submit" name="decision" value="approve" disabled={pending} className={buttonClass}>
          Approve
        </button>
        <button type="submit" name="decision" value="reject" disabled={pending} className={ghostButtonClass}>
          Reject
        </button>
      </div>
      <FormMessage error={state.error} message={state.message} />
    </form>
  );
}
