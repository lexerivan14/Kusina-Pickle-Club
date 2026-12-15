"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formText, parseForm, resultState, type ActionState } from "@/lib/actions";
import { requireAdmin } from "@/lib/auth/guards";
import {
  courtHoursSchema,
  courtPhotoFileSchema,
  courtPhotoOrderSchema,
  courtSchema,
  venueSchema,
} from "@/lib/schemas/admin";
import { idSchema } from "@/lib/schemas/player";
import { rpcErrorMessage } from "@/lib/rpc-errors";
import { COURT_PHOTO_BUCKET, IMAGE_EXT, photoPathFromUrl, publicPhotoUrl } from "@/lib/storage";

const FK_VIOLATION = "23503";
const refresh = () => revalidatePath("/", "layout");

export async function saveVenue(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(venueSchema, {
    id: formText(formData, "id") || undefined,
    name: formText(formData, "name"),
    address: formText(formData, "address"),
    description: formText(formData, "description"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const { id, ...values } = parsed.data;

  const { error } = id
    ? await supabase.from("venues").update(values).eq("id", id)
    : await supabase.from("venues").insert(values);
  if (error) return { error: "Could not save the venue. The name may already exist." };
  refresh();
  return { message: "Venue saved." };
}

export async function deleteVenue(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(idSchema, { id: formText(formData, "id") });
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase.from("venues").delete().eq("id", parsed.data.id);
  if (error) {
    return { error: (error as { code?: string }).code === FK_VIOLATION ? "Delete or move this venue's courts first." : "Could not delete the venue." };
  }
  refresh();
  redirect("/admin/courts");
}

export async function saveCourt(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(courtSchema, {
    id: formText(formData, "id") || undefined,
    venueId: formText(formData, "venueId"),
    name: formText(formData, "name"),
    surfaceType: formText(formData, "surfaceType"),
    hourlyRate: formText(formData, "hourlyRate"),
    status: formText(formData, "status") || "active",
    description: formText(formData, "description"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const { id, venueId, surfaceType, hourlyRate, ...rest } = parsed.data;
  const values = { ...rest, venue_id: venueId, surface_type: surfaceType, hourly_rate: hourlyRate };

  const { error } = id
    ? await supabase.from("courts").update(values).eq("id", id)
    : await supabase.from("courts").insert(values);
  if (error) return { error: "Could not save the court. The name may already exist." };
  refresh();
  return { message: "Court saved." };
}

export async function deleteCourt(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(idSchema, { id: formText(formData, "id") });
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase.rpc("delete_court", { p_id: parsed.data.id });
  if (error) return { error: rpcErrorMessage(error.message) };
  refresh();
  redirect("/admin/courts");
}

export async function saveCourtHours(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const courtId = parseForm(idSchema, { id: formText(formData, "courtId") });
  if (!courtId.ok) return { error: courtId.error };

  const week = Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    openTime: formText(formData, `open_${weekday}`),
    closeTime: formText(formData, `close_${weekday}`),
    isClosed: formData.get(`closed_${weekday}`) === "on",
  }));
  const parsed = parseForm(courtHoursSchema, week);
  if (!parsed.ok) return { error: parsed.error };

  const rows = parsed.data.map((d) => ({
    court_id: courtId.data.id,
    weekday: d.weekday,
    open_time: d.isClosed && d.closeTime <= d.openTime ? "06:00" : d.openTime,
    close_time: d.isClosed && d.closeTime <= d.openTime ? "22:00" : d.closeTime,
    is_closed: d.isClosed,
  }));
  const { error } = await supabase.from("court_hours").upsert(rows, { onConflict: "court_id,weekday" });
  if (error) return { error: "Could not save the hours." };
  refresh();
  return { message: "Hours saved." };
}

export async function uploadCourtPhoto(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const courtId = parseForm(idSchema, { id: formText(formData, "courtId") });
  if (!courtId.ok) return { error: courtId.error };
  const file = formData.get("photo");
  if (!(file instanceof File)) return { error: "Choose an image." };
  const parsed = parseForm(courtPhotoFileSchema, { type: file.type, size: file.size });
  if (!parsed.ok) return { error: parsed.error };

  const path = `${courtId.data.id}/${crypto.randomUUID()}.${IMAGE_EXT[file.type]}`;
  const { error: uploadError } = await supabase.storage.from(COURT_PHOTO_BUCKET).upload(path, file, {
    contentType: file.type,
  });
  if (uploadError) return { error: "Could not upload the photo." };

  const { error } = await supabase
    .from("court_photos")
    .insert({ court_id: courtId.data.id, url: publicPhotoUrl(path), alt: "" });
  if (error) {
    await supabase.storage.from(COURT_PHOTO_BUCKET).remove([path]);
    return { error: "Could not save the photo." };
  }
  refresh();
  return { message: "Photo uploaded." };
}

export async function setPhotoOrder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(courtPhotoOrderSchema, {
    courtId: formText(formData, "courtId"),
    photoIds: formText(formData, "photoIds").split(",").filter(Boolean),
  });
  if (!parsed.ok) return { error: parsed.error };

  const { error } = await supabase.rpc("set_court_photo_order", {
    p_court_id: parsed.data.courtId,
    p_photo_ids: parsed.data.photoIds,
  });
  if (!error) refresh();
  return resultState(error, "Photo order saved.");
}

export async function deleteCourtPhoto(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseForm(idSchema, { id: formText(formData, "id") });
  if (!parsed.ok) return { error: parsed.error };

  const { data: photo } = await supabase.from("court_photos").select("url").eq("id", parsed.data.id).single();
  const { error } = await supabase.from("court_photos").delete().eq("id", parsed.data.id);
  if (error) return { error: "Could not delete the photo." };

  const path = photoPathFromUrl(photo?.url);
  if (path) await supabase.storage.from(COURT_PHOTO_BUCKET).remove([path]);
  refresh();
  return { message: "Photo deleted." };
}
