import { LogOut } from "lucide-react";
import { signOut } from "@/actions/auth";
import type { Role } from "@/lib/auth/schemas";
import { cn } from "@/lib/utils";
import { Logo, SiteFooter } from "@/components/brand";
import { MobileMenu, NavLinks, type NavItem } from "@/components/nav-links";

const playerLinks: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/venues", label: "Courts" },
  { href: "/open-play", label: "Open Play" },
  { href: "/bookings", label: "Bookings" },
  { href: "/receipts", label: "Receipts" },
  { href: "/profile", label: "Profile" },
];

function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut} className={className}>
      <button
        type="submit"
        className="inline-flex h-11 items-center gap-2 px-3 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <LogOut className="size-4" aria-hidden="true" />
        Log out
      </button>
    </form>
  );
}

export function AppShell({
  email,
  role,
  wide = false,
  children,
}: {
  email: string;
  role: Role;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const links = role === "admin" ? [...playerLinks, { href: "/admin", label: "Admin" }] : playerLinks;
  return (
    <div className="flex flex-1 flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-6">
          <Logo />
          <nav aria-label="Main" className="hidden min-w-0 flex-1 lg:block">
            <NavLinks items={links} />
          </nav>
          <div className="ml-auto hidden items-center gap-1 lg:flex">
            <span className="max-w-48 truncate text-sm text-muted-foreground" title={email}>
              {email}
            </span>
            <SignOutButton />
          </div>
          <div className="ml-auto lg:hidden">
            <MobileMenu
              items={links}
              footer={
                <>
                  <span className="text-sm text-muted-foreground">{email}</span>
                  <SignOutButton className="-ml-3" />
                </>
              }
            />
          </div>
        </div>
      </header>
      <main className={cn("mx-auto w-full flex-1 px-6 py-10 sm:py-14", wide ? "max-w-6xl" : "max-w-4xl")}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
