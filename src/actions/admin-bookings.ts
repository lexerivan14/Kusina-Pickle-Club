"use server";

import { revalidatePath } from "next/cache";
import { formText, parseForm, type ActionState } from "@/lib/actions";
import { rpcErrorMessage } from "@/lib/rpc-errors";
import { requireAdmin } from "@/lib/auth/guards";
import { bookingDecisionSchema } from "@/lib/schemas/admin";

export async function decideBooking(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(bookingDecisionSchema, {
    bookingId: formText(formData, "bookingId"),
    decision: formText(formData, "decision"),
    note: formText(formData, "note"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const { bookingId, decision, note } = parsed.data;

  const { error } = await supabase.rpc("decide_booking", {
    p_booking_id: bookingId,
    p_decision: decision,
    p_note: note,
  });
  if (error) return { error: rpcErrorMessage(error.message) };

  revalidatePath("/admin", "layout");
  revalidatePath("/bookings");
  return { message: decision === "approve" ? "Booking approved." : "Booking rejected." };
}
