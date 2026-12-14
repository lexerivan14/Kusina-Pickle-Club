import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createDb, expectDenied, type Db } from "../helpers/db";
import { manilaDate, toManilaDate } from "@/lib/time";

const PLAYER = "22222222-2222-4222-8222-222222222222";
const ADMIN = "11111111-1111-4111-8111-111111111111";
const COURT1 = "c0000000-0000-4000-8000-000000000001";
const COURT3 = "c0000000-0000-4000-8000-000000000003"; // 500/h
const COURT4 = "c0000000-0000-4000-8000-000000000004"; // maintenance
const OPEN_PLAY_1 = "f0000000-0000-4000-8000-000000000001"; // 12 players, fee 150, tomorrow 18:00

let db: Db;
beforeAll(async () => {
  db = await createDb({ seed: true });
}, 60_000);
afterAll(async () => {
  await db.close();
});

/** Manila slot `days` from now at `hour`, lasting `hours`. */
function slot(days: number, hour: number, hours = 1) {
  const day = manilaDate(new Date(Date.now() + days * 86_400_000));
  const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
  return {
    start: toManilaDate(day, hh(hour)).toISOString(),
    end: toManilaDate(day, hh(hour + hours)).toISOString(),
  };
}

const book = (user: string | null, court: string, s: { start: string; end: string }) =>
  asUser(db, user, async () => {
    const r = await db.query<{ id: string }>("select public.book_court($1, $2, $3) as id", [court, s.start, s.end]);
    return r.rows[0].id;
  });

describe("venues, hours and photos", () => {
  it("every court belongs to a venue and has 7 operating-hour rows", async () => {
    const orphan = await db.query("select 1 from public.courts where venue_id is null");
    expect(orphan.rows).toHaveLength(0);
    const hours = await db.query("select court_id, count(*)::int n from public.court_hours group by court_id");
    expect(hours.rows).toHaveLength(4);
    expect(hours.rows.every((r) => (r as { n: number }).n === 7)).toBe(true);
  });

  it("anon can read venues, court hours and photos", async () => {
    await asUser(db, null, async () => {
      expect((await db.query("select 1 from public.venues")).rows.length).toBeGreaterThan(0);
      expect((await db.query("select 1 from public.court_hours")).rows.length).toBe(28);
      await db.query("select 1 from public.court_photos");
    });
  });
});

describe("book_court", () => {
  it("creates a pending booking priced by hours, plus a receipt", async () => {
    const id = await book(PLAYER, COURT3, slot(5, 10, 2));
    const b = await db.query<{ status: string; total_amount: string; user_id: string }>(
      "select status, total_amount, user_id from public.bookings where id = $1", [id]);
    expect(b.rows[0]).toEqual({ status: "pending", total_amount: "1000.00", user_id: PLAYER });
    const r = await db.query<{ amount: string; reference_code: string }>(
      "select amount, reference_code from public.receipts where booking_id = $1", [id]);
    expect(r.rows[0].amount).toBe("1000.00");
    expect(r.rows[0].reference_code).toMatch(/^KPC-[A-Z0-9]{8}$/);
  });

  it("rejects anonymous callers", async () => {
    await expect(book(null, COURT3, slot(6, 10))).rejects.toThrow(/not authenticated|permission denied/i);
  });

  it("rejects an overlapping slot but allows back-to-back", async () => {
    await book(PLAYER, COURT3, slot(7, 10, 2));
    await expect(book(ADMIN, COURT3, slot(7, 11, 2))).rejects.toThrow(/slot_unavailable/);
    await expect(book(ADMIN, COURT3, slot(7, 10, 1))).rejects.toThrow(/slot_unavailable/);
    await expect(book(ADMIN, COURT3, slot(7, 12, 1))).resolves.toBeTruthy();
  });

  it("frees the slot after cancellation", async () => {
    const id = await book(PLAYER, COURT3, slot(8, 9));
    await asUser(db, PLAYER, () => db.query("select public.cancel_booking($1)", [id]));
    await expect(book(ADMIN, COURT3, slot(8, 9))).resolves.toBeTruthy();
  });

  it("rejects outside operating hours", async () => {
    await expect(book(PLAYER, COURT3, slot(9, 5, 2))).rejects.toThrow(/outside_hours/);
    await expect(book(PLAYER, COURT3, slot(9, 21, 2))).rejects.toThrow(/outside_hours/);
  });

  it("rejects the past, over 4 hours, and part-hour starts", async () => {
    await expect(book(PLAYER, COURT3, slot(-1, 10))).rejects.toThrow(/in_the_past/);
    await expect(book(PLAYER, COURT3, slot(9, 8, 5))).rejects.toThrow(/invalid_duration/);
    const s = slot(9, 10);
    await expect(book(PLAYER, COURT3, { start: new Date(Date.parse(s.start) + 30 * 60_000).toISOString(), end: s.end }))
      .rejects.toThrow(/invalid_duration/);
  });

  it("rejects a court under maintenance", async () => {
    await expect(book(PLAYER, COURT4, slot(9, 10))).rejects.toThrow(/court_unavailable/);
  });

  it("rejects a slot covered by a court block", async () => {
    const s = slot(10, 14, 2);
    await db.query("insert into public.court_blocks (court_id, start_time, end_time, reason) values ($1,$2,$3,'Maintenance')", [COURT3, s.start, s.end]);
    await expect(book(PLAYER, COURT3, slot(10, 15))).rejects.toThrow(/slot_unavailable/);
    await expect(book(PLAYER, COURT3, slot(10, 16))).resolves.toBeTruthy();
  });

  it("rejects a slot that overlaps an Open Play on the same court", async () => {
    await expect(book(PLAYER, COURT1, slot(1, 18, 1))).rejects.toThrow(/slot_unavailable/);
  });

  it("cannot be written directly by players", async () => {
    const s = slot(11, 10);
    await expectDenied(asUser(db, PLAYER, () =>
      db.query("insert into public.bookings (court_id, user_id, start_time, end_time, total_amount) values ($1,$2,$3,$4,0)",
        [COURT3, PLAYER, s.start, s.end])));
  });
});

describe("cancel_booking", () => {
  it("cancels own pending booking", async () => {
    const id = await book(PLAYER, COURT3, slot(12, 10));
    await asUser(db, PLAYER, () => db.query("select public.cancel_booking($1)", [id]));
    const r = await db.query<{ status: string }>("select status from public.bookings where id = $1", [id]);
    expect(r.rows[0].status).toBe("cancelled");
  });

  it("cannot cancel another player's booking", async () => {
    const id = await book(PLAYER, COURT3, slot(12, 12));
    await expectDenied(asUser(db, ADMIN, () => db.query("select public.cancel_booking($1)", [id])));
  });

  it("cannot cancel twice or after it started", async () => {
    const id = await book(PLAYER, COURT3, slot(12, 14));
    await asUser(db, PLAYER, () => db.query("select public.cancel_booking($1)", [id]));
    await expect(asUser(db, PLAYER, () => db.query("select public.cancel_booking($1)", [id]))).rejects.toThrow(/not_cancellable/);

    const past = slot(-2, 10);
    const old = await db.query<{ id: string }>(
      "insert into public.bookings (court_id, user_id, start_time, end_time, total_amount) values ($1,$2,$3,$4,0) returning id",
      [COURT3, PLAYER, past.start, past.end]);
    await expect(asUser(db, PLAYER, () => db.query("select public.cancel_booking($1)", [old.rows[0].id]))).rejects.toThrow(/not_cancellable/);
  });
});

describe("join_open_play / leave_open_play", () => {
  const join = (user: string | null, id: string, slots: number) =>
    asUser(db, user, async () => {
      const r = await db.query<{ id: string }>("select public.join_open_play($1, $2) as id", [id, slots]);
      return r.rows[0].id;
    });

  it("joins with 1-4 slots and issues a receipt of fee x slots", async () => {
    const entry = await join(PLAYER, OPEN_PLAY_1, 3);
    const r = await db.query<{ amount: string }>("select amount from public.receipts where open_play_entry_id = $1", [entry]);
    expect(r.rows[0].amount).toBe("450.00");
  });

  it("rejects 0 and 5 slots", async () => {
    await expect(join(ADMIN, OPEN_PLAY_1, 0)).rejects.toThrow(/invalid_slots/);
    await expect(join(ADMIN, OPEN_PLAY_1, 5)).rejects.toThrow(/invalid_slots/);
  });

  it("rejects joining twice", async () => {
    await expect(join(PLAYER, OPEN_PLAY_1, 1)).rejects.toThrow(/already_joined/);
  });

  it("rejects joining over capacity", async () => {
    await db.query("update public.open_plays set max_players = 4 where id = $1", [OPEN_PLAY_1]);
    await expect(join(ADMIN, OPEN_PLAY_1, 2)).rejects.toThrow(/not_enough_spots/);
    await expect(join(ADMIN, OPEN_PLAY_1, 1)).resolves.toBeTruthy();
    await db.query("update public.open_plays set max_players = 12 where id = $1", [OPEN_PLAY_1]);
  });

  it("rejects anonymous callers and closed sessions", async () => {
    await expect(join(null, OPEN_PLAY_1, 1)).rejects.toThrow(/not authenticated|permission denied/i);
    await db.query("update public.open_plays set status = 'closed' where id = 'f0000000-0000-4000-8000-000000000002'");
    await expect(join(ADMIN, "f0000000-0000-4000-8000-000000000002", 1)).rejects.toThrow(/not_open/);
    await db.query("update public.open_plays set status = 'open' where id = 'f0000000-0000-4000-8000-000000000002'");
  });

  it("roster shows first names and slots; taken counts joined slots only", async () => {
    const roster = await asUser(db, null, () =>
      db.query<{ display_name: string; slots_reserved: number }>("select * from public.open_play_roster($1)", [OPEN_PLAY_1]));
    expect(roster.rows).toContainEqual({ display_name: "Demo", slots_reserved: 3 });
    const counts = await asUser(db, null, () =>
      db.query<{ open_play_id: string; taken: number }>("select * from public.open_play_taken()"));
    expect(counts.rows.find((r) => r.open_play_id === OPEN_PLAY_1)?.taken).toBe(4);
  });

  it("leave frees the spots and cannot be done for someone else", async () => {
    const e = await db.query<{ id: string }>(
      "select id from public.open_play_entries where user_id = $1 and open_play_id = $2 and status = 'joined'", [PLAYER, OPEN_PLAY_1]);
    await expectDenied(asUser(db, ADMIN, () => db.query("select public.leave_open_play($1)", [e.rows[0].id])));
    await asUser(db, PLAYER, () => db.query("select public.leave_open_play($1)", [e.rows[0].id]));
    const counts = await db.query<{ taken: number }>("select taken from public.open_play_taken() where open_play_id = $1", [OPEN_PLAY_1]);
    expect(counts.rows[0].taken).toBe(1);
    await expect(join(PLAYER, OPEN_PLAY_1, 4)).resolves.toBeTruthy(); // can rejoin
  });
});

describe("court_busy", () => {
  it("lists bookings, open plays and blocks for a day without user data", async () => {
    const day = manilaDate(new Date(Date.now() + 20 * 86_400_000));
    const s = slot(20, 10);
    await book(PLAYER, COURT3, s);
    const b = slot(20, 14, 2);
    await db.query("insert into public.court_blocks (court_id, start_time, end_time, reason) values ($1,$2,$3,'Clinic')", [COURT3, b.start, b.end]);
    const r = await asUser(db, null, () =>
      db.query<Record<string, unknown>>("select * from public.court_busy($1, $2::date)", [COURT3, day]));
    expect(r.rows.map((x) => x.kind).sort()).toEqual(["block", "booking"]);
    expect(Object.keys(r.rows[0]).sort()).toEqual(["end_time", "kind", "label", "start_time"]);

    const op = await asUser(db, null, () =>
      db.query<{ kind: string; label: string }>("select * from public.court_busy($1, $2::date)", [COURT1, manilaDate(new Date(Date.now() + 86_400_000))]));
    expect(op.rows).toContainEqual(expect.objectContaining({ kind: "open_play", label: "Evening Open Play" }));
  });

  it("ignores cancelled bookings", async () => {
    const s = slot(21, 10);
    const id = await book(PLAYER, COURT3, s);
    await asUser(db, PLAYER, () => db.query("select public.cancel_booking($1)", [id]));
    const r = await db.query("select * from public.court_busy($1, $2::date)", [COURT3, manilaDate(new Date(Date.now() + 21 * 86_400_000))]);
    expect(r.rows).toHaveLength(0);
  });
});

describe("contact messages", () => {
  it("anon can submit through the RPC but cannot read or insert directly", async () => {
    await asUser(db, null, () => db.query("select public.submit_contact_message('Ana','ana@example.com','Do you rent paddles?')"));
    await expectDenied(asUser(db, null, () => db.query("select * from public.contact_messages")));
    await expectDenied(asUser(db, null, () =>
      db.query("insert into public.contact_messages (name,email,message) values ('a','b@c.de','hello there')")));
  });

  it("links a logged-in sender and only admins can read the inbox", async () => {
    await asUser(db, PLAYER, () => db.query("select public.submit_contact_message('Demo','player@kusinapickle.test','Court lights out?')"));
    const own = await asUser(db, PLAYER, () => db.query("select * from public.contact_messages"));
    expect(own.rows).toHaveLength(0);
    const all = await asUser(db, ADMIN, () => db.query<{ user_id: string | null }>("select user_id from public.contact_messages order by created_at"));
    expect(all.rows).toHaveLength(2);
    expect(all.rows[1].user_id).toBe(PLAYER);
  });

  it("validates input", async () => {
    await expect(asUser(db, null, () => db.query("select public.submit_contact_message('','x','y')"))).rejects.toThrow(/invalid_message/);
  });
});

describe("profile avatar", () => {
  it("player can set own avatar_url but still not change role", async () => {
    await asUser(db, PLAYER, () => db.query("update public.profiles set avatar_url = 'u/a.png' where id = $1", [PLAYER]));
    const r = await db.query<{ avatar_url: string }>("select avatar_url from public.profiles where id = $1", [PLAYER]);
    expect(r.rows[0].avatar_url).toBe("u/a.png");
    await expectDenied(asUser(db, PLAYER, () => db.query("update public.profiles set role = 'admin' where id = $1", [PLAYER])));
  });
});
