"use server";

import { revalidatePath } from "next/cache";
import { formText, parseForm, type ActionState } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth/guards";
import { idSchema } from "@/lib/schemas/player";

export async function markMessageRead(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(idSchema, { id: formText(formData, "id") });
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase.from("contact_messages").update({ status: "read" }).eq("id", parsed.data.id);
  if (error) return { error: "Could not update the message." };

  revalidatePath("/admin", "layout");
  return { message: "Marked as read." };
}
