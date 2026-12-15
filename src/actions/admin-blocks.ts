"use server";

import { revalidatePath } from "next/cache";
import { formText, parseForm, resultState, type ActionState } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth/guards";
import { courtBlockSchema } from "@/lib/schemas/admin";
import { idSchema } from "@/lib/schemas/player";

export async function createBlock(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(courtBlockSchema, {
    courtId: formText(formData, "courtId"),
    start: formText(formData, "start"),
    end: formText(formData, "end"),
    reason: formText(formData, "reason"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const { courtId, start, end, reason } = parsed.data;

  const { error } = await supabase.rpc("create_court_block", {
    p_court_id: courtId,
    p_start: start,
    p_end: end,
    p_reason: reason,
  });
  if (!error) revalidatePath("/admin/blocks");
  return resultState(error, "Block created.");
}

export async function removeBlock(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(idSchema, { id: formText(formData, "id") });
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase.rpc("delete_court_block", { p_id: parsed.data.id });
  if (!error) revalidatePath("/admin/blocks");
  return resultState(error, "Block removed.");
}
