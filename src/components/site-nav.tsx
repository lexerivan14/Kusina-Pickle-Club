import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/guards";
import { Logo } from "@/components/brand";
import { MobileMenu, NavLinks, type NavItem } from "@/components/nav-links";
import { buttonVariants } from "@/components/ui/button";

const links: NavItem[] = [
  { href: "/venues", label: "Courts" },
  { href: "/open-play", label: "Open Play" },
  { href: "/contact", label: "Contact" },
];

export async function AccountLink() {
  const { id } = await getOptionalUser();
  return id ? (
    <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
      Dashboard
    </Link>
  ) : (
    <>
      <Link
        href="/login"
        className="inline-flex h-11 items-center px-3 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        Log in
      </Link>
      <Link href="/signup" className={buttonVariants()}>
        Sign up
      </Link>
    </>
  );
}

export function SiteNav({ account }: { account: React.ReactNode }) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-6">
        <Logo />
        <nav aria-label="Main" className="hidden flex-1 md:block">
          <NavLinks items={links} />
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex">{account}</div>
        <div className="ml-auto md:hidden">
          <MobileMenu items={links} footer={account} />
        </div>
      </div>
    </header>
  );
}
