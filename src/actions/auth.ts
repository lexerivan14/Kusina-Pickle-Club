"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { signInSchema, signUpSchema } from "@/lib/auth/schemas";
import { formText as text, type ActionState } from "@/lib/actions";

export type AuthState = ActionState;

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signInSchema.safeParse({
    email: text(formData, "email"),
    password: text(formData, "password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Invalid email or password." };

  redirect(safeNextPath(text(formData, "next")));
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  // Role is never accepted from the client: the DB trigger always creates a player.
  const parsed = signUpSchema.safeParse({
    fullName: text(formData, "fullName"),
    email: text(formData, "email"),
    password: text(formData, "password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { fullName, email, password } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) {
    // Server log only: the browser gets a generic message.
    console.error("signUp failed:", error.code ?? error.status, error.message);
    return { error: "Could not create the account. Try a different email." };
  }
  if (!data.session) return { message: "Check your email to confirm your account." };

  redirect(safeNextPath(text(formData, "next")));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
