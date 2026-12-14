"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formText, parseForm, requireUserId, type ActionState } from "@/lib/actions";
import { rpcErrorMessage } from "@/lib/rpc-errors";
import { bookingSlotSchema, idSchema } from "@/lib/schemas/player";

export async function bookCourt(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(bookingSlotSchema, {
    courtId: formText(formData, "courtId"),
    start: formText(formData, "start"),
    end: formText(formData, "end"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const { data } = parsed;

  const supabase = await createClient();
  await requireUserId(supabase, `/courts/${data.courtId}`);
  const { error: rpcError } = await supabase.rpc("book_court", {
    p_court_id: data.courtId,
    p_start: data.start,
    p_end: data.end,
  });
  if (rpcError) return { error: rpcErrorMessage(rpcError.message) };

  revalidatePath("/bookings");
  redirect("/bookings");
}

export async function cancelBooking(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(idSchema, { id: formText(formData, "id") });
  if (!parsed.ok) return { error: parsed.error };
  const { data } = parsed;

  const supabase = await createClient();
  await requireUserId(supabase, "/bookings");
  const { error: rpcError } = await supabase.rpc("cancel_booking", { p_booking_id: data.id });
  if (rpcError) return { error: rpcErrorMessage(rpcError.message) };

  revalidatePath("/bookings");
  revalidatePath("/dashboard");
  return { message: "Booking cancelled." };
}
