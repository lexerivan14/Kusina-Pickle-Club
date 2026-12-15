"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string };

function isActive(pathname: string | null, href: string, exact: boolean) {
  if (pathname === null) return false;
  if (exact || href === "/admin") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

type NavLinksProps = { items: NavItem[]; className?: string; exact?: boolean };

// usePathname() is runtime data: under cacheComponents it must sit inside <Suspense>.
// The fallback renders the same links, unmarked, so the prerendered shell is complete.
function WithPathname({ children }: { children: (pathname: string | null) => React.ReactNode }) {
  return <Suspense fallback={children(null)}><ReadPathname>{children}</ReadPathname></Suspense>;
}

function ReadPathname({ children }: { children: (pathname: string | null) => React.ReactNode }) {
  return children(usePathname());
}

export function NavLinks(props: NavLinksProps) {
  return <WithPathname>{(pathname) => <NavLinksView {...props} pathname={pathname} />}</WithPathname>;
}

// Nav words with the current page marked: aria-current and a 2px bar under it.
// The underline draws on hover.
function NavLinksView({ items, className, exact = false, pathname }: NavLinksProps & { pathname: string | null }) {
  return (
    <ul className={cn("flex items-center gap-1", className)}>
      {items.map((item) => {
        const active = isActive(pathname, item.href, exact);
        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-flex h-11 items-center px-3 text-[15px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
                "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-ink/30 after:transition-transform after:duration-200 hover:after:scale-x-100",
                active && "text-foreground after:scale-x-100 after:bg-primary",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// Phone menu: a full-width sheet under the header, 56px rows; closes when a link is tapped.
export function MobileMenu({ items, footer }: { items: NavItem[]; footer?: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-11 items-center justify-center rounded-md border border-border transition-colors hover:bg-surface"
      >
        {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
      </button>
      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-border bg-background">
          <ul className="mx-auto max-w-6xl px-6 py-2">
            <WithPathname>
              {(pathname) =>
                items.map((item) => (
                  <li key={item.href} className="border-b border-border">
                    <Link
                      href={item.href}
                      aria-current={pathname === item.href ? "page" : undefined}
                      className="flex h-14 items-center text-lg font-medium aria-[current=page]:text-primary"
                      onClick={() => setOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))
              }
            </WithPathname>
          </ul>
          {footer && <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-6">{footer}</div>}
        </div>
      )}
    </div>
  );
}
