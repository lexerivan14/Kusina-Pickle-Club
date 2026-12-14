import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/guards";

const links = [
  { href: "/venues", label: "Courts" },
  { href: "/open-play", label: "Open Play" },
  { href: "/contact", label: "Contact" },
];

export async function AccountLink() {
  const { id } = await getOptionalUser();
  return id ? (
    <Link href="/dashboard" className="underline">
      Dashboard
    </Link>
  ) : (
    <>
      <Link href="/login">Log in</Link>
      <Link href="/signup" className="underline">
        Sign up
      </Link>
    </>
  );
}

export function SiteNav({ account }: { account: React.ReactNode }) {
  return (
    <header className="flex items-center gap-6 border-b border-zinc-200 px-6 py-3 text-sm dark:border-zinc-800">
      <Link href="/" className="font-semibold">
        Kusina Pickle Club
      </Link>
      <nav className="flex flex-1 gap-4">
        {links.map((l) => (
          <Link key={l.href} href={l.href}>
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="flex gap-3">{account}</div>
    </header>
  );
}
