import { Suspense } from "react";
import { AccountLink, SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/brand";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteNav
        account={
          <Suspense>
            <AccountLink />
          </Suspense>
        }
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10 sm:py-14">{children}</main>
      <SiteFooter />
    </div>
  );
}
