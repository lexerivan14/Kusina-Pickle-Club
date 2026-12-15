"use client";

import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { useResultToast } from "@/components/toast";
import { decideBooking } from "@/actions/admin-bookings";
import type { ActionState } from "@/lib/actions";
import { buttonClass, FormMessage, ghostButtonClass, inputClass } from "@/components/ui";

export function BookingDecisionForm({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(decideBooking, {});
  const [choice, setChoice] = useState<"approve" | "reject">("approve");
  useResultToast(state);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="bookingId" value={bookingId} />
      <label className="flex flex-col gap-1 text-sm">
        Admin note
        <input name="note" maxLength={500} className={inputClass} placeholder="Required when rejecting" />
      </label>
      <div className="flex gap-2">
        <button type="submit" name="decision" value="approve" disabled={pending} onClick={() => setChoice("approve")} className={buttonClass}>
          {pending && choice === "approve" && <Loader2 className="animate-spin" aria-hidden="true" />}
          Approve
        </button>
        <button type="submit" name="decision" value="reject" disabled={pending} onClick={() => setChoice("reject")} className={ghostButtonClass}>
          {pending && choice === "reject" && <Loader2 className="animate-spin" aria-hidden="true" />}
          Reject
        </button>
      </div>
      <FormMessage error={state.error} message={state.message} />
    </form>
  );
}
