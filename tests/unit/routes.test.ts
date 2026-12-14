import { describe, expect, it } from "vitest";
import { isProtectedPath } from "@/lib/auth/routes";
import { safeNextPath } from "@/lib/auth/redirect";

describe("isProtectedPath", () => {
  it.each(["/dashboard", "/bookings", "/receipts", "/receipts/abc", "/profile", "/admin", "/admin/courts", "/bookings/123"])(
    "protects %s",
    (p) => expect(isProtectedPath(p)).toBe(true),
  );

  it.each(["/", "/login", "/signup", "/courts", "/venues", "/open-play", "/open-play/abc", "/contact", "/administrator", "/dashboards"])(
    "leaves %s public",
    (p) => expect(isProtectedPath(p)).toBe(false),
  );
});

describe("safeNextPath", () => {
  it("keeps same-origin paths", () => {
    expect(safeNextPath("/bookings?x=1")).toBe("/bookings?x=1");
  });

  it.each([null, undefined, "", "bookings", "//evil.test", "/\\evil.test", "https://evil.test", "javascript:alert(1)"])(
    "falls back for %s",
    (v) => expect(safeNextPath(v as string | null | undefined)).toBe("/dashboard"),
  );
});
