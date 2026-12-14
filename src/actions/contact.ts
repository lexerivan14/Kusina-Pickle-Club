"use server";

import { createClient } from "@/lib/supabase/server";
import { formText, parseForm, type ActionState } from "@/lib/actions";
import { rpcErrorMessage } from "@/lib/rpc-errors";
import { contactSchema } from "@/lib/schemas/player";

// Open to visitors: the RPC links the message to the user when signed in.
export async function submitContact(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(contactSchema, {
    name: formText(formData, "name"),
    email: formText(formData, "email"),
    message: formText(formData, "message"),
  });
  if (!parsed.ok) return { error: parsed.error };
  const { data } = parsed;

  const supabase = await createClient();
  const { error: rpcError } = await supabase.rpc("submit_contact_message", {
    p_name: data.name,
    p_email: data.email,
    p_message: data.message,
  });
  if (rpcError) return { error: rpcErrorMessage(rpcError.message) };
  return { message: "Thanks! We'll get back to you soon." };
}
