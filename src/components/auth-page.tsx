import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/brand";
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
// Form on the left, a court photograph on the right from 1024px.
export function AuthPage({ mode, searchParams }: { mode: "login" | "signup"; searchParams: SearchParams }) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-16">
          <Suspense>
            <AuthContent mode={mode} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <div className="relative hidden overflow-hidden bg-surface lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element -- static stand-in photograph */}
        <img
          src={mode === "login" ? "/img/paddles-at-net.jpg" : "/img/balls-in-bag.jpg"}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    </div>
  );
}
