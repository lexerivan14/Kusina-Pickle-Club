"use server";

import { revalidatePath } from "next/cache";
import { formText, parseForm, resultState, type ActionState } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth/guards";
import { courtPhotoFileSchema, openPlaySchema } from "@/lib/schemas/admin";
import { idSchema } from "@/lib/schemas/player";
import { COURT_PHOTO_BUCKET, IMAGE_EXT, publicPhotoUrl } from "@/lib/storage";

export async function saveOpenPlay(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(openPlaySchema, {
    id: formText(formData, "id") || undefined,
    courtId: formText(formData, "courtId"),
    title: formText(formData, "title"),
    date: formText(formData, "date"),
    startTime: formText(formData, "startTime"),
    endTime: formText(formData, "endTime"),
    maxPlayers: formText(formData, "maxPlayers"),
    fee: formText(formData, "fee"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const v = parsed.data;

  let imageUrl: string | null = null;
  let imagePath: string | null = null;
  const cover = formData.get("image");
  if (cover instanceof File && cover.size > 0) {
    const file = parseForm(courtPhotoFileSchema, { type: cover.type, size: cover.size });
    if (!file.ok) return { error: file.error };
    imagePath = `open-plays/${crypto.randomUUID()}.${IMAGE_EXT[cover.type]}`;
    const { error: uploadError } = await supabase.storage.from(COURT_PHOTO_BUCKET).upload(imagePath, cover, {
      contentType: cover.type,
    });
    if (uploadError) return { error: "Could not upload the cover image." };
    imageUrl = publicPhotoUrl(imagePath);
  }

  const { error } = await supabase.rpc("save_open_play", {
    p_id: v.id ?? null,
    p_court_id: v.courtId,
    p_title: v.title,
    p_start: v.start,
    p_end: v.end,
    p_max_players: v.maxPlayers,
    p_fee: v.fee,
    p_image_url: imageUrl,
  });
  if (error && imagePath) await supabase.storage.from(COURT_PHOTO_BUCKET).remove([imagePath]);
  if (!error) revalidatePath("/", "layout");
  return resultState(error, "Open play saved.");
}

export async function cancelOpenPlay(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(idSchema, { id: formText(formData, "id") });
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase.rpc("cancel_open_play", { p_id: parsed.data.id });
  if (!error) revalidatePath("/", "layout");
  return resultState(error, "Open play cancelled.");
}
