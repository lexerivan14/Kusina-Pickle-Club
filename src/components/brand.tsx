import { cacheLife } from "next/cache";
import Link from "next/link";
import { cn } from "@/lib/utils";

// The club's mark: three balls and the kitchen square, in court blue.
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-[22px] shrink-0 fill-primary", className)}>
      <circle cx="6.5" cy="6.5" r="4.5" />
      <circle cx="17.5" cy="6.5" r="4.5" />
      <circle cx="6.5" cy="17.5" r="4.5" />
      <rect x="13" y="13" width="9" height="9" rx="1.5" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5 font-display text-xl font-medium tracking-tight whitespace-nowrap", className)}
    >
      <Mark />
      Kusina Pickle Club
    </Link>
  );
}

// Cached per the Next 16 docs (blocking-prerender-current-time): prerender stays static.
async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const year = await getCurrentYear();
  return (
    <footer className="no-print mt-auto border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <Mark className="size-4" />
          Court rentals and Open Play in Metro Manila
        </span>
        <span>© {year} Kusina Pickle Club</span>
      </div>
    </footer>
  );
}
