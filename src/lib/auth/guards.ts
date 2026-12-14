import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "./schemas";

// Reads the session cookie, so callers must render behind <Suspense>.
// Identity comes from getClaims() (verified JWT), never getSession().
export async function requireUser() {
  await connection(); // session checks are per request (JWT expiry reads the clock)
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", claims.sub)
    .single();
  if (!profile) redirect("/login");

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    role: profile.role as Role,
    supabase,
  };
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

// For public pages that tweak their UI when signed in. Never redirects.
// Reads the session cookie, so callers must render behind <Suspense>.
export async function getOptionalUser() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  return { id: sub ?? null, supabase };
}
