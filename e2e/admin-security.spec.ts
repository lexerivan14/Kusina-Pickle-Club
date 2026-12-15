import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { register, uniqueEmail, PASSWORD } from "./helpers";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const ZERO = "00000000-0000-4000-8000-000000000000";

const ADMIN_ROUTES = ["/admin", "/admin/bookings", "/admin/courts", "/admin/open-plays", "/admin/blocks", "/admin/players", "/admin/inbox"];

test.describe("admin routes", () => {
  for (const route of ADMIN_ROUTES) {
    test(`visitor is sent to login from ${route}`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
    });

    test(`player is redirected away from ${route}`, async ({ page }) => {
      await register(page);
      await page.goto(route);
      await expect(page).not.toHaveURL(/\/admin/);
      await expect(page).toHaveURL(/\/dashboard/);
    });
  }

  test("player does not see an Admin link", async ({ page }) => {
    await register(page);
    await expect(page.getByRole("link", { name: "Admin", exact: true })).toHaveCount(0);
  });
});

test.describe("direct Supabase REST as a signed-in player", () => {
  let token: string;
  const headers = () => ({
    apikey: KEY,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  });
  const rest = (method: string, path: string, body?: unknown) =>
    fetch(`${URL_}/rest/v1/${path}`, { method, headers: headers(), body: body ? JSON.stringify(body) : undefined });

  test.beforeAll(async () => {
    const email = uniqueEmail("sec");
    const c = createClient(URL_, KEY, { auth: { persistSession: false } });
    const { error } = await c.auth.signUp({ email, password: PASSWORD, options: { data: { full_name: "Sec Player" } } });
    expect(error).toBeNull();
    const { data, error: signInError } = await c.auth.signInWithPassword({ email, password: PASSWORD });
    expect(signInError).toBeNull();
    token = data.session!.access_token;
  });

  const denied = async (res: Response) => {
    if (res.status === 403 || res.status === 401) return;
    expect(res.ok, `status ${res.status}`).toBe(true);
    const body = await res.json();
    expect(body).toEqual([]);
  };

  const tables: Record<string, { insert: unknown; filter: string; patch: unknown }> = {
    venues: { insert: { name: "Hack" }, filter: "name=neq.__none__", patch: { name: "Hack" } },
    courts: { insert: { name: "Hack", surface_type: "x", hourly_rate: 1 }, filter: "name=neq.__none__", patch: { hourly_rate: 0 } },
    court_photos: { insert: { court_id: ZERO, url: "x" }, filter: "url=neq.__none__", patch: { url: "x" } },
    court_hours: { insert: { court_id: ZERO, weekday: 1, open_time: "06:00", close_time: "07:00" }, filter: "weekday=gte.0", patch: { is_closed: true } },
    court_blocks: { insert: { court_id: ZERO, start_time: "2031-01-01T00:00:00Z", end_time: "2031-01-01T01:00:00Z" }, filter: "reason=neq.__none__", patch: { reason: "x" } },
    open_plays: { insert: { court_id: ZERO, title: "x", start_time: "2031-01-01T00:00:00Z", end_time: "2031-01-01T01:00:00Z", max_players: 4 }, filter: "title=neq.__none__", patch: { fee: 0 } },
    bookings: { insert: { court_id: ZERO, user_id: ZERO, start_time: "2031-01-01T00:00:00Z", end_time: "2031-01-01T01:00:00Z", total_amount: 0 }, filter: "status=neq.__none__", patch: { status: "approved" } },
    contact_messages: { insert: { name: "x", email: "x@x.test", message: "x" }, filter: "status=neq.__none__", patch: { status: "read" } },
  };

  for (const [table, t] of Object.entries(tables)) {
    test(`POST ${table} is denied`, async () => denied(await rest("POST", table, t.insert)));
    test(`PATCH ${table} changes nothing`, async () => denied(await rest("PATCH", `${table}?${t.filter}`, t.patch)));
    test(`DELETE ${table} deletes nothing`, async () => denied(await rest("DELETE", `${table}?${t.filter}`)));
  }

  test("admin RPCs are denied", async () => {
    const calls: [string, unknown][] = [
      ["decide_booking", { p_booking_id: ZERO, p_decision: "approve", p_note: "" }],
      ["create_court_block", { p_court_id: ZERO, p_start: "2031-01-01T00:00:00Z", p_end: "2031-01-01T01:00:00Z", p_reason: "" }],
      ["delete_court_block", { p_id: ZERO }],
      ["save_open_play", { p_id: null, p_court_id: ZERO, p_title: "x", p_start: "2031-01-01T00:00:00Z", p_end: "2031-01-01T01:00:00Z", p_max_players: 4, p_fee: 0, p_image_url: null }],
      ["cancel_open_play", { p_id: ZERO }],
      ["delete_court", { p_id: ZERO }],
      ["set_court_photo_order", { p_court_id: ZERO, p_photo_ids: [ZERO] }],
    ];
    for (const [fn, body] of calls) {
      const res = await rest("POST", `rpc/${fn}`, body);
      expect([401, 403], `${fn} -> ${res.status}`).toContain(res.status);
    }
  });

  test("players cannot read blocks, inbox or other profiles", async () => {
    for (const path of ["court_blocks?select=id", "contact_messages?select=id"]) {
      const res = await rest("GET", path);
      expect(res.ok).toBe(true);
      expect(await res.json()).toEqual([]);
    }
    const profiles = await (await rest("GET", "profiles?select=id")).json();
    expect(profiles).toHaveLength(1);
  });
});
