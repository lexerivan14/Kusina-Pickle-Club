// Path prefixes that need a signed-in user. Role checks (admin) live in guards.ts.
const PROTECTED_PREFIXES = ["/dashboard", "/bookings", "/receipts", "/profile", "/admin"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
