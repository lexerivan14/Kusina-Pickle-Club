export const DEFAULT_AFTER_LOGIN = "/dashboard";

// Only same-origin absolute paths. Blocks "//host", "/\host" and full URLs (open redirect).
export function safeNextPath(raw: string | null | undefined): string {
  if (typeof raw === "string" && /^\/(?![/\\])[^\\\r\n]*$/.test(raw)) return raw;
  return DEFAULT_AFTER_LOGIN;
}
