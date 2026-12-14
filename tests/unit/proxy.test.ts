import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getClaims } }),
}));

import { updateSession } from "@/lib/supabase/proxy";

const signedIn = () => getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });
const signedOut = () => getClaims.mockResolvedValue({ data: null, error: null });
const req = (path: string) => new NextRequest(`http://localhost:3000${path}`);

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-key";
  getClaims.mockReset();
});

describe("updateSession (route protection)", () => {
  it.each(["/dashboard", "/bookings", "/receipts", "/admin", "/admin/courts"])(
    "redirects visitors from %s to /login with a next param",
    async (path) => {
      signedOut();
      const res = await updateSession(req(path));
      expect(res.status).toBe(307);
      const loc = new URL(res.headers.get("location")!);
      expect(loc.pathname).toBe("/login");
      expect(loc.searchParams.get("next")).toBe(path);
    },
  );

  it("redirects when getClaims returns an error", async () => {
    getClaims.mockResolvedValue({ data: null, error: new Error("bad jwt") });
    const res = await updateSession(req("/bookings"));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/login");
  });

  it.each(["/", "/login", "/signup", "/courts"])("lets visitors view %s", async (path) => {
    signedOut();
    const res = await updateSession(req(path));
    expect(res.headers.get("location")).toBeNull();
  });

  it("lets signed-in users through to protected routes", async () => {
    signedIn();
    const res = await updateSession(req("/dashboard"));
    expect(res.headers.get("location")).toBeNull();
  });
});
