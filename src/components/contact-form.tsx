"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { useResultToast } from "@/components/toast";
import { submitContact } from "@/actions/contact";
import type { ActionState } from "@/lib/actions";
import { buttonClass, FormMessage, inputClass } from "@/components/ui";

export function ContactForm({ name = "", email = "" }: { name?: string; email?: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(submitContact, {});
  useResultToast(state);
  return (
    <form action={action} className="flex max-w-lg flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Name
        <input name="name" defaultValue={name} required maxLength={100} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Email
        <input name="email" type="email" defaultValue={email} required className={inputClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Message
        <textarea name="message" required minLength={10} maxLength={2000} rows={5} className={inputClass} />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? "Sending…" : "Send message"}
      </button>
      <FormMessage error={state.error} message={state.message} />
    </form>
  );
}
