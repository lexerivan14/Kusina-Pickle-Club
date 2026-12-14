import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { safeNextPath } from "@/lib/auth/redirect";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

async function AuthContent({
  mode,
  searchParams,
}: {
  mode: "login" | "signup";
  searchParams: SearchParams;
}) {
  const { next } = await searchParams;
  return <AuthForm mode={mode} next={safeNextPath(typeof next === "string" ? next : null)} />;
}

// searchParams is runtime data, so it is read behind <Suspense> (cacheComponents).
export function AuthPage({ mode, searchParams }: { mode: "login" | "signup"; searchParams: SearchParams }) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <Suspense>
        <AuthContent mode={mode} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
