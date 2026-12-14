"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formText, parseForm, requireUserId, type ActionState } from "@/lib/actions";
import { rpcErrorMessage } from "@/lib/rpc-errors";
import { idSchema, openPlayJoinSchema } from "@/lib/schemas/player";

export async function joinOpenPlay(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(openPlayJoinSchema, {
    openPlayId: formText(formData, "openPlayId"),
    slots: formText(formData, "slots"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const { data } = parsed;

  const supabase = await createClient();
  await requireUserId(supabase, `/open-play/${data.openPlayId}`);
  const { error: rpcError } = await supabase.rpc("join_open_play", {
    p_open_play_id: data.openPlayId,
    p_slots: data.slots,
  });
  if (rpcError) return { error: rpcErrorMessage(rpcError.message) };

  revalidatePath("/open-play", "layout");
  revalidatePath("/dashboard");
  return { message: "You're in!" };
}

export async function leaveOpenPlay(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(idSchema, { id: formText(formData, "id") });
  if (!parsed.ok) return { error: parsed.error };
  const { data } = parsed;

  const supabase = await createClient();
  await requireUserId(supabase, "/dashboard");
  const { error: rpcError } = await supabase.rpc("leave_open_play", { p_entry_id: data.id });
  if (rpcError) return { error: rpcErrorMessage(rpcError.message) };

  revalidatePath("/open-play", "layout");
  revalidatePath("/dashboard");
  return { message: "You left this Open Play." };
}
