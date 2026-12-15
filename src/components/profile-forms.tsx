"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { useResultToast } from "@/components/toast";
import { updateAvatar, updateProfile } from "@/actions/profile";
import type { ActionState } from "@/lib/actions";
import { buttonClass, FormMessage, inputClass } from "@/components/ui";

export function ProfileForm({ fullName }: { fullName: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateProfile, {});
  useResultToast(state);
  return (
    <form action={action} className="flex max-w-sm flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Full name
        <input name="fullName" defaultValue={fullName} required maxLength={100} className={inputClass} />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? "Saving…" : "Save profile"}
      </button>
      <FormMessage error={state.error} message={state.message} />
    </form>
  );
}

export function AvatarForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateAvatar, {});
  useResultToast(state);
  return (
    <form action={action} className="flex max-w-sm flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Profile photo (PNG, JPEG or WebP, up to 2 MB)
        <input name="avatar" type="file" accept="image/png,image/jpeg,image/webp" required className={inputClass} />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? "Uploading…" : "Upload photo"}
      </button>
      <FormMessage error={state.error} message={state.message} />
    </form>
  );
}
