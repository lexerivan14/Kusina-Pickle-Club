"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formText, parseForm, requireUserId, type ActionState } from "@/lib/actions";
import { avatarFileSchema, profileUpdateSchema } from "@/lib/schemas/player";

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(profileUpdateSchema, { fullName: formText(formData, "fullName") });
  if (!parsed.ok) return { error: parsed.error };
  const { data } = parsed;

  const supabase = await createClient();
  const uid = await requireUserId(supabase, "/profile");
  const { error: dbError } = await supabase.from("profiles").update({ full_name: data.fullName }).eq("id", uid);
  if (dbError) return { error: "Could not save your profile." };

  revalidatePath("/profile");
  return { message: "Profile saved." };
}

export async function updateAvatar(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const file = formData.get("avatar");
  if (!(file instanceof File)) return { error: "Choose an image." };
  const parsed = parseForm(avatarFileSchema, { type: file.type, size: file.size });
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const uid = await requireUserId(supabase, "/profile");

  // RLS on storage.objects only lets a player write inside their own <uid>/ folder.
  const path = `${uid}/${Date.now()}.${EXT[file.type]}`;
  const { data: old } = await supabase.from("profiles").select("avatar_url").eq("id", uid).single();
  const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, {
    contentType: file.type,
  });
  if (uploadError) return { error: "Could not upload the photo." };

  const { error: dbError } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", uid);
  if (dbError) return { error: "Could not save your photo." };

  if (old?.avatar_url) await supabase.storage.from("avatars").remove([old.avatar_url]);
  revalidatePath("/profile");
  return { message: "Photo updated." };
}
