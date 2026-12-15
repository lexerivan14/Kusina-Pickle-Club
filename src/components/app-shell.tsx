import Link from "next/link";
import { signOut } from "@/actions/auth";
import type { Role } from "@/lib/auth/schemas";

const playerLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/venues", label: "Courts" },
  { href: "/open-play", label: "Open Play" },
  { href: "/bookings", label: "Bookings" },
  { href: "/receipts", label: "Receipts" },
  { href: "/profile", label: "Profile" },
  { href: "/contact", label: "Contact" },
];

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
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center gap-6 border-b border-zinc-200 px-6 py-3 text-sm dark:border-zinc-800">
        <Link href="/" className="font-semibold">
          Kusina Pickle Club
        </Link>
        <nav className="flex flex-1 gap-4">
          {playerLinks.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
          {role === "admin" && <Link href="/admin">Admin</Link>}
        </nav>
        <span className="text-zinc-500">{email}</span>
        <form action={signOut}>
          <button type="submit" className="underline">
            Log out
          </button>
        </form>
      </header>
      <main className={`mx-auto w-full flex-1 px-6 py-10 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>{children}</main>
    </div>
  );
}
