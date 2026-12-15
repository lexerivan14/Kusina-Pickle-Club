"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { signIn, signUp, type AuthState } from "@/actions/auth";
import { Button, FormMessage, Input, Label } from "@/components/ui";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const isLogin = mode === "login";
  const [state, action, pending] = useActionState<AuthState, FormData>(
    isLogin ? signIn : signUp,
    {},
  );

  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">{isLogin ? "Log in" : "Create an account"}</h1>
        <p className="text-[15px] text-muted-foreground">
          {isLogin ? "Book courts and track your requests." : "One account books courts and Open Play slots."}
        </p>
      </div>
      <input type="hidden" name="next" value={next} />
      {!isLogin && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" name="fullName" autoComplete="name" required />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          minLength={isLogin ? undefined : 8}
          required
        />
        {!isLogin && <p className="text-sm text-muted-foreground">At least 8 characters.</p>}
      </div>
      <FormMessage error={state.error} message={state.message} />
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {isLogin ? "Log in" : "Sign up"}
      </Button>
      <p className="text-sm text-muted-foreground">
        {isLogin ? "No account? " : "Already have an account? "}
        <Link href={isLogin ? "/signup" : "/login"} className="font-medium text-primary underline-offset-4 hover:underline">
          {isLogin ? "Sign up" : "Log in"}
        </Link>
      </p>
    </form>
  );
}
