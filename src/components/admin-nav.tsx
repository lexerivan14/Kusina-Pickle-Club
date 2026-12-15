import Link from "next/link";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/courts", label: "Courts" },
  { href: "/admin/open-plays", label: "Open Play" },
  { href: "/admin/blocks", label: "Blocks" },
  { href: "/admin/players", label: "Players" },
  { href: "/admin/inbox", label: "Inbox" },
];

export function AdminNav() {
  return (
    <nav aria-label="Admin" className="mb-8 flex flex-wrap gap-2 border-b border-zinc-200 pb-3 text-sm dark:border-zinc-800">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="rounded-md px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-900">
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
