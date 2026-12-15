"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { useResultToast } from "@/components/toast";
import type { ActionState } from "@/lib/actions";
import { buttonClass, FormMessage, ghostButtonClass } from "@/components/ui";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  fields?: Record<string, string>;
  label: string;
  variant?: "primary" | "ghost";
  children?: React.ReactNode;
  className?: string;
};

// One form shell for every "post hidden ids (+ optional inputs), show the result" action.
export function ActionForm({ action, fields = {}, label, variant = "primary", children, className }: Props) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {});
  useResultToast(state);
  return (
    <form action={formAction} className={className ?? "flex flex-col gap-3"}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
      <button type="submit" disabled={pending} className={variant === "ghost" ? ghostButtonClass : buttonClass}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {label}
      </button>
      <FormMessage error={state.error} message={state.message} />
    </form>
  );
}
