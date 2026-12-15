export const COURT_PHOTO_BUCKET = "court-photos";
const PUBLIC_PREFIX = `/storage/v1/object/public/${COURT_PHOTO_BUCKET}/`;

export const IMAGE_EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export function publicPhotoUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}${PUBLIC_PREFIX}${path}`;
}

/** Object path inside the bucket for a URL made by publicPhotoUrl, or null for foreign URLs. */
export function photoPathFromUrl(url: string | null | undefined) {
  const at = url?.indexOf(PUBLIC_PREFIX) ?? -1;
  return url && at >= 0 ? url.slice(at + PUBLIC_PREFIX.length) : null;
}
