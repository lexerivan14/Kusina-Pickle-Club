import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
const single = vi.fn();
const client = {
  auth: { getClaims },
  from: () => ({ select: () => ({ eq: () => ({ single }) }) }),
};

// connection() only works inside a request.
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => client }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

import { requireAdmin, requireUser } from "@/lib/auth/guards";

const asClaims = (sub: string | null) =>
  getClaims.mockResolvedValue(
    sub ? { data: { claims: { sub, email: `${sub}@x.test` } }, error: null } : { data: null, error: null },
  );

beforeEach(() => {
  getClaims.mockReset();
  single.mockReset();
});

describe("requireUser", () => {
  it("redirects visitors to /login", async () => {
    asClaims(null);
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });

  it("redirects when the profile row is missing", async () => {
    asClaims("u1");
    single.mockResolvedValue({ data: null, error: { message: "no rows" } });
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });

  it("returns id, email and role for a signed-in player", async () => {
    asClaims("u1");
    single.mockResolvedValue({ data: { role: "player" }, error: null });
    await expect(requireUser()).resolves.toMatchObject({
      id: "u1",
      email: "u1@x.test",
      role: "player",
    });
  });
});

describe("requireAdmin", () => {
  it("redirects visitors to /login", async () => {
    asClaims(null);
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/login");
  });

  it("blocks players", async () => {
    asClaims("u1");
    single.mockResolvedValue({ data: { role: "player" }, error: null });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/dashboard");
  });

  it("allows admins", async () => {
    asClaims("a1");
    single.mockResolvedValue({ data: { role: "admin" }, error: null });
    await expect(requireAdmin()).resolves.toMatchObject({ id: "a1", role: "admin" });
  });
});
