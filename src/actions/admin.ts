"use server";

import { requireAdmin } from "@/lib/auth/guards";
import { setRoleSchema } from "@/lib/auth/schemas";

// Admin-only. The guard runs first; RLS and the profiles trigger enforce it again in the DB.
export async function setUserRole(userId: string, role: string): Promise<{ error?: string }> {
  const { supabase } = await requireAdmin();

  const parsed = setRoleSchema.safeParse({ userId, role });
  if (!parsed.success) return { error: "Invalid user or role." };

  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.userId);
  if (error) return { error: "Could not update the role." };
  return {};
}
