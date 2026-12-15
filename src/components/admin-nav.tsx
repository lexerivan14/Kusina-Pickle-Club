import { NavLinks, type NavItem } from "@/components/nav-links";

const LINKS: NavItem[] = [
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
    <nav aria-label="Admin" className="no-print mb-10 overflow-x-auto border-b border-border">
      <p className="mb-1 text-[13px] font-medium text-muted-foreground">Admin</p>
      <NavLinks items={LINKS} className="-ml-3" />
    </nav>
  );
}
