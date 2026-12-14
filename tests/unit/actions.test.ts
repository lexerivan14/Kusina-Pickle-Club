import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = {
  getClaims: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
};
const single = vi.fn();
const updateEq = vi.fn();
const update = vi.fn(() => ({ eq: updateEq }));
const client = {
  auth,
  from: () => ({ select: () => ({ eq: () => ({ single }) }), update }),
};

// connection() only works inside a request.
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => client }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

import { signIn, signOut, signUp } from "@/actions/auth";
import { setUserRole } from "@/actions/admin";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

beforeEach(() => {
  for (const fn of Object.values(auth)) fn.mockReset();
  single.mockReset();
  update.mockClear();
  updateEq.mockReset();
});

describe("signIn", () => {
  it("rejects invalid input without calling Supabase", async () => {
    const r = await signIn({}, form({ email: "nope", password: "" }));
    expect(r.error).toBeTruthy();
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("returns a generic error on bad credentials", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    const r = await signIn({}, form({ email: "a@b.test", password: "secret123" }));
    expect(r.error).toBe("Invalid email or password.");
  });

  it("redirects to the safe next path on success", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await expect(
      signIn({}, form({ email: "a@b.test", password: "secret123", next: "/bookings" })),
    ).rejects.toThrow("REDIRECT:/bookings");
  });

  it("ignores an off-site next path", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await expect(
      signIn({}, form({ email: "a@b.test", password: "secret123", next: "//evil.test" })),
    ).rejects.toThrow("REDIRECT:/dashboard");
  });
});

describe("signUp", () => {
  it("rejects short passwords", async () => {
    const r = await signUp({}, form({ fullName: "Ann", email: "a@b.test", password: "123" }));
    expect(r.error).toBeTruthy();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("sends only the name as metadata, never a role", async () => {
    auth.signUp.mockResolvedValue({ data: { session: {} }, error: null });
    await expect(
      signUp({}, form({ fullName: "Ann", email: "a@b.test", password: "secret123", role: "admin" })),
    ).rejects.toThrow("REDIRECT:/dashboard");
    expect(auth.signUp).toHaveBeenCalledWith({
      email: "a@b.test",
      password: "secret123",
      options: { data: { full_name: "Ann" } },
    });
  });
});

describe("signOut", () => {
  it("signs out and redirects to /login", async () => {
    auth.signOut.mockResolvedValue({ error: null });
    await expect(signOut()).rejects.toThrow("REDIRECT:/login");
    expect(auth.signOut).toHaveBeenCalled();
  });
});

describe("setUserRole (admin-only mutation)", () => {
  const target = "00000000-0000-4000-8000-000000000001";

  it("blocks visitors", async () => {
    auth.getClaims.mockResolvedValue({ data: null, error: null });
    await expect(setUserRole(target, "admin")).rejects.toThrow("REDIRECT:/login");
    expect(update).not.toHaveBeenCalled();
  });

  it("blocks players and never touches the database", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: "p1" } }, error: null });
    single.mockResolvedValue({ data: { role: "player" }, error: null });
    await expect(setUserRole(target, "admin")).rejects.toThrow("REDIRECT:/dashboard");
    expect(update).not.toHaveBeenCalled();
  });

  it("lets admins change a role", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: "a1" } }, error: null });
    single.mockResolvedValue({ data: { role: "admin" }, error: null });
    updateEq.mockResolvedValue({ error: null });
    await expect(setUserRole(target, "admin")).resolves.toEqual({});
    expect(update).toHaveBeenCalledWith({ role: "admin" });
  });

  it("rejects invalid roles and ids", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: "a1" } }, error: null });
    single.mockResolvedValue({ data: { role: "admin" }, error: null });
    expect((await setUserRole(target, "superuser")).error).toBeTruthy();
    expect((await setUserRole("not-a-uuid", "admin")).error).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
  });
});
