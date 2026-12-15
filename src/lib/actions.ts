import { redirect } from "next/navigation";
import type { z } from "zod";
import { safeNextPath } from "@/lib/auth/redirect";
import { rpcErrorMessage } from "@/lib/rpc-errors";

export type ActionState = { error?: string; message?: string };

export const formText = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

/** First zod issue as an ActionState, or the parsed data. */
export function parseForm<S extends z.ZodType>(
  schema: S,
  input: unknown,
): { ok: true; data: z.output<S> } | { ok: false; error: string } {
  const parsed = schema.safeParse(input);
  return parsed.success
    ? { ok: true, data: parsed.data }
    : { ok: false, error: parsed.error.issues[0]?.message ?? "Check your input." };
}

type ClaimsClient = {
  auth: { getClaims: () => Promise<{ data: { claims?: { sub?: string } } | null }> };
};

/** Verified user id (getClaims, never getSession) or redirect to /login. */
export async function requireUserId(supabase: ClaimsClient, next: string): Promise<string> {
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (!sub) redirect(`/login?next=${encodeURIComponent(safeNextPath(next))}`);
  return sub;
}

/** ActionState for a finished RPC or table write: friendly error, or the success message. */
export function resultState(error: { message: string } | null, success: string): ActionState {
  return error ? { error: rpcErrorMessage(error.message) } : { message: success };
}
