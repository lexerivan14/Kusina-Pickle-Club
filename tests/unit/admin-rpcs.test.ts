import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createDb, expectDenied, type Db } from "../helpers/db";
import { manilaDate, toManilaDate } from "@/lib/time";

const PLAYER = "22222222-2222-4222-8222-222222222222";
const ADMIN = "11111111-1111-4111-8111-111111111111";
const COURT1 = "c0000000-0000-4000-8000-000000000001";
const COURT2 = "c0000000-0000-4000-8000-000000000002";
const COURT3 = "c0000000-0000-4000-8000-000000000003";
const COURT4 = "c0000000-0000-4000-8000-000000000004";
const OPEN_PLAY_1 = "f0000000-0000-4000-8000-000000000001";
const VENUE = "a0000000-0000-4000-8000-000000000001";

let db: Db;
beforeAll(async () => {
  db = await createDb({ seed: true });
}, 60_000);
afterAll(async () => {
  await db.close();
});

function slot(days: number, hour: number, hours = 1) {
  const day = manilaDate(new Date(Date.now() + days * 86_400_000));
  const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
  return {
    start: toManilaDate(day, hh(hour)).toISOString(),
    end: toManilaDate(day, hh(hour + hours)).toISOString(),
  };
}

type Slot = { start: string; end: string };
const as = <T>(user: string | null, fn: () => Promise<T>) => asUser(db, user, fn);
const rpc = (user: string | null, sql: string, params: unknown[]) => as(user, () => db.query(sql, params));

const book = async (court: string, s: Slot, user = PLAYER) => {
  const r = await rpc(user, "select public.book_court($1,$2,$3) as id", [court, s.start, s.end]);
  return (r.rows[0] as { id: string }).id;
};
const decide = (user: string | null, id: string, decision: string, note: string | null) =>
  rpc(user, "select public.decide_booking($1,$2,$3)", [id, decision, note]);
const createBlock = async (user: string | null, court: string, s: Slot, reason = "Maintenance") => {
  const r = await rpc(user, "select public.create_court_block($1,$2,$3,$4) as id", [court, s.start, s.end, reason]);
  return (r.rows[0] as { id: string }).id;
};
const saveOpenPlay = async (
  user: string | null,
  o: { id?: string | null; court?: string; title?: string; s: Slot; max?: number; fee?: number; image?: string | null },
) => {
  const r = await rpc(user, "select public.save_open_play($1,$2,$3,$4,$5,$6,$7,$8) as id", [
    o.id ?? null, o.court ?? COURT1, o.title ?? "Test Open Play", o.s.start, o.s.end, o.max ?? 8, o.fee ?? 100, o.image ?? null,
  ]);
  return (r.rows[0] as { id: string }).id;
};
const one = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];

describe("decide_booking", () => {
  it("approves a pending booking and stores the admin note", async () => {
    const id = await book(COURT3, slot(10, 9));
    await decide(ADMIN, id, "approve", "See you there");
    const b = await one<{ status: string; admin_note: string; decided_by: string }>(
      "select status, admin_note, decided_by from public.bookings where id = $1", [id]);
    expect(b).toEqual({ status: "approved", admin_note: "See you there", decided_by: ADMIN });
  });

  it("rejects a pending booking with a note and frees the slot", async () => {
    const s = slot(10, 12);
    const id = await book(COURT3, s);
    await decide(ADMIN, id, "reject", "Court reserved for a tournament");
    const b = await one<{ status: string; admin_note: string }>("select status, admin_note from public.bookings where id = $1", [id]);
    expect(b).toEqual({ status: "rejected", admin_note: "Court reserved for a tournament" });
    await expect(book(COURT3, s, ADMIN)).resolves.toBeTruthy();
  });

  it("requires a note to reject", async () => {
    const id = await book(COURT3, slot(10, 15));
    await expect(decide(ADMIN, id, "reject", "  ")).rejects.toThrow(/note_required/);
    await expect(decide(ADMIN, id, "reject", null)).rejects.toThrow(/note_required/);
  });

  it("rejects unknown decisions", async () => {
    const id = await book(COURT3, slot(10, 17));
    await expect(decide(ADMIN, id, "maybe", "x")).rejects.toThrow(/invalid_decision/);
  });

  it("only decides pending bookings", async () => {
    const id = await book(COURT3, slot(11, 9));
    await decide(ADMIN, id, "approve", null);
    await expect(decide(ADMIN, id, "approve", null)).rejects.toThrow(/not_pending/);
    await expect(decide(ADMIN, id, "reject", "late")).rejects.toThrow(/not_pending/);
  });

  it("refuses to approve when a block was added over the pending booking", async () => {
    const s = slot(12, 9);
    const id = await book(COURT3, s);
    await db.query("insert into public.court_blocks (court_id, start_time, end_time, reason) values ($1,$2,$3,'direct')", [
      COURT3, s.start, s.end,
    ]);
    await expect(decide(ADMIN, id, "approve", null)).rejects.toThrow(/slot_unavailable/);
    await db.query("delete from public.court_blocks where reason = 'direct'");
  });

  it("refuses to approve when an Open Play was scheduled over the pending booking", async () => {
    const s = slot(12, 11);
    const id = await book(COURT3, s);
    await db.query(
      "insert into public.open_plays (court_id, title, start_time, end_time, max_players, fee) values ($1,'Direct',$2,$3,8,0)",
      [COURT3, s.start, s.end],
    );
    await expect(decide(ADMIN, id, "approve", null)).rejects.toThrow(/slot_unavailable/);
    await db.query("delete from public.open_plays where title = 'Direct'");
  });

  it("ignores a cancelled Open Play when approving", async () => {
    const s = slot(12, 13);
    const id = await book(COURT3, s);
    await db.query(
      "insert into public.open_plays (court_id, title, start_time, end_time, max_players, fee, status) values ($1,'Gone',$2,$3,8,0,'cancelled')",
      [COURT3, s.start, s.end],
    );
    await expect(decide(ADMIN, id, "approve", null)).resolves.toBeTruthy();
  });

  it("denies players and anonymous callers", async () => {
    const id = await book(COURT3, slot(13, 9));
    await expectDenied(decide(PLAYER, id, "approve", null));
    await expectDenied(decide(null, id, "approve", null));
  });
});

describe("create_court_block / delete_court_block", () => {
  it("lets an admin block and unblock a window", async () => {
    const id = await createBlock(ADMIN, COURT2, slot(20, 8, 2), "Resurfacing");
    const b = await one<{ reason: string; created_by: string }>("select reason, created_by from public.court_blocks where id = $1", [id]);
    expect(b).toEqual({ reason: "Resurfacing", created_by: ADMIN });
    await rpc(ADMIN, "select public.delete_court_block($1)", [id]);
    expect(await one("select 1 from public.court_blocks where id = $1", [id])).toBeUndefined();
  });

  it("makes the window busy for players booking", async () => {
    const s = slot(21, 8, 2);
    await createBlock(ADMIN, COURT2, s);
    await expect(book(COURT2, s)).rejects.toThrow(/slot_unavailable/);
  });

  it("refuses a block over a pending or approved booking", async () => {
    const s = slot(22, 9);
    const id = await book(COURT3, s);
    await expect(createBlock(ADMIN, COURT3, s)).rejects.toThrow(/block_conflict/);
    await decide(ADMIN, id, "approve", null);
    await expect(createBlock(ADMIN, COURT3, slot(22, 8, 2))).rejects.toThrow(/block_conflict/);
  });

  it("allows a block over a rejected or cancelled booking", async () => {
    const s = slot(23, 9);
    const id = await book(COURT3, s);
    await decide(ADMIN, id, "reject", "No");
    await expect(createBlock(ADMIN, COURT3, s)).resolves.toBeTruthy();
  });

  it("refuses a block over an active Open Play", async () => {
    const s = slot(30, 9, 2);
    await saveOpenPlay(ADMIN, { court: COURT2, s });
    await expect(createBlock(ADMIN, COURT2, slot(30, 10))).rejects.toThrow(/block_conflict/);
  });

  it("refuses an overlapping block but allows back-to-back", async () => {
    await createBlock(ADMIN, COURT4, slot(24, 8, 2));
    await expect(createBlock(ADMIN, COURT4, slot(24, 9, 2))).rejects.toThrow(/block_conflict/);
    await expect(createBlock(ADMIN, COURT4, slot(24, 10, 1))).resolves.toBeTruthy();
  });

  it("refuses an empty or reversed range", async () => {
    const s = slot(25, 9);
    await expect(createBlock(ADMIN, COURT4, { start: s.end, end: s.start })).rejects.toThrow(/invalid_range/);
  });

  it("denies players and anonymous callers", async () => {
    await expectDenied(createBlock(PLAYER, COURT4, slot(26, 9)));
    await expectDenied(createBlock(null, COURT4, slot(26, 9)));
    const id = await createBlock(ADMIN, COURT4, slot(26, 9));
    await expectDenied(rpc(PLAYER, "select public.delete_court_block($1)", [id]));
  });
});

describe("save_open_play / cancel_open_play", () => {
  it("creates an open session with a cover image", async () => {
    const id = await saveOpenPlay(ADMIN, { court: COURT1, s: slot(40, 8, 2), title: "New", max: 12, fee: 200, image: "open-plays/a.jpg" });
    const r = await one<{ title: string; max_players: number; fee: string; status: string; image_url: string }>(
      "select title, max_players, fee, status, image_url from public.open_plays where id = $1", [id]);
    expect(r).toEqual({ title: "New", max_players: 12, fee: "200.00", status: "open", image_url: "open-plays/a.jpg" });
  });

  it("edits an existing session", async () => {
    const id = await saveOpenPlay(ADMIN, { court: COURT1, s: slot(41, 8, 2), title: "Before" });
    await saveOpenPlay(ADMIN, { id, court: COURT1, s: slot(41, 8, 3), title: "After", max: 16, fee: 50 });
    const r = await one<{ title: string; max_players: number }>("select title, max_players from public.open_plays where id = $1", [id]);
    expect(r).toEqual({ title: "After", max_players: 16 });
  });

  it("an edit may overlap its own previous time", async () => {
    const id = await saveOpenPlay(ADMIN, { court: COURT1, s: slot(42, 8, 2) });
    await expect(saveOpenPlay(ADMIN, { id, court: COURT1, s: slot(42, 9, 2) })).resolves.toBe(id);
  });

  it("refuses overlap with another open play, pending booking, approved booking or block", async () => {
    await saveOpenPlay(ADMIN, { court: COURT1, s: slot(43, 8, 2) });
    await expect(saveOpenPlay(ADMIN, { court: COURT1, s: slot(43, 9, 2) })).rejects.toThrow(/slot_unavailable/);
    const bid = await book(COURT3, slot(43, 12));
    await expect(saveOpenPlay(ADMIN, { court: COURT3, s: slot(43, 12) })).rejects.toThrow(/slot_unavailable/);
    await decide(ADMIN, bid, "approve", null);
    await expect(saveOpenPlay(ADMIN, { court: COURT3, s: slot(43, 11, 2) })).rejects.toThrow(/slot_unavailable/);
    await createBlock(ADMIN, COURT4, slot(43, 14));
    await expect(saveOpenPlay(ADMIN, { court: COURT4, s: slot(43, 14) })).rejects.toThrow(/slot_unavailable/);
  });

  it("refuses to shrink capacity below the players already joined", async () => {
    await asUser(db, PLAYER, () => db.query("select public.join_open_play($1, 3)", [OPEN_PLAY_1]));
    const op = await one<{ court_id: string; start_time: string; end_time: string }>(
      "select court_id, start_time, end_time from public.open_plays where id = $1", [OPEN_PLAY_1]);
    const s = { start: new Date(op.start_time).toISOString(), end: new Date(op.end_time).toISOString() };
    await expect(saveOpenPlay(ADMIN, { id: OPEN_PLAY_1, court: op.court_id, s, max: 2 })).rejects.toThrow(/capacity_below_joined/);
    await expect(saveOpenPlay(ADMIN, { id: OPEN_PLAY_1, court: op.court_id, s, max: 3 })).resolves.toBe(OPEN_PLAY_1);
  });

  it("refuses invalid ranges and capacity", async () => {
    const s = slot(44, 9);
    await expect(saveOpenPlay(ADMIN, { s: { start: s.end, end: s.start } })).rejects.toThrow(/invalid_range/);
    await expect(saveOpenPlay(ADMIN, { s, max: 0 })).rejects.toThrow(/invalid_capacity/);
  });

  it("cancel_open_play closes the session and cancels every entry", async () => {
    const id = await saveOpenPlay(ADMIN, { court: COURT2, s: slot(45, 8, 2), max: 8 });
    await asUser(db, PLAYER, () => db.query("select public.join_open_play($1, 2)", [id]));
    await rpc(ADMIN, "select public.cancel_open_play($1)", [id]);
    expect((await one<{ status: string }>("select status from public.open_plays where id = $1", [id])).status).toBe("cancelled");
    const entries = await db.query<{ status: string }>("select status from public.open_play_entries where open_play_id = $1", [id]);
    expect(entries.rows.map((e) => e.status)).toEqual(["cancelled"]);
  });

  it("a cancelled session frees its time slot", async () => {
    const s = slot(46, 8, 2);
    const id = await saveOpenPlay(ADMIN, { court: COURT2, s });
    await rpc(ADMIN, "select public.cancel_open_play($1)", [id]);
    await expect(book(COURT2, s)).resolves.toBeTruthy();
  });

  it("denies players and anonymous callers", async () => {
    await expectDenied(saveOpenPlay(PLAYER, { s: slot(47, 9) }));
    await expectDenied(saveOpenPlay(null, { s: slot(47, 9) }));
    await expectDenied(rpc(PLAYER, "select public.cancel_open_play($1)", [OPEN_PLAY_1]));
  });
});

describe("delete_court", () => {
  const newCourt = async (name: string) => {
    const r = await db.query<{ id: string }>(
      "insert into public.courts (venue_id, name, surface_type, hourly_rate) values ($1,$2,'hard',100) returning id", [VENUE, name]);
    return r.rows[0].id;
  };

  it("deletes an unused court with its hours", async () => {
    const id = await newCourt("Scratch A");
    await rpc(ADMIN, "select public.delete_court($1)", [id]);
    expect(await one("select 1 from public.courts where id = $1", [id])).toBeUndefined();
    expect(await one("select 1 from public.court_hours where court_id = $1", [id])).toBeUndefined();
  });

  it("refuses to delete a court with an upcoming booking or open play", async () => {
    const id = await newCourt("Scratch B");
    await book(id, slot(50, 9));
    await expect(rpc(ADMIN, "select public.delete_court($1)", [id])).rejects.toThrow(/court_in_use/);
    const id2 = await newCourt("Scratch C");
    await saveOpenPlay(ADMIN, { court: id2, s: slot(50, 9, 2) });
    await expect(rpc(ADMIN, "select public.delete_court($1)", [id2])).rejects.toThrow(/court_in_use/);
  });

  it("denies players", async () => {
    await expectDenied(rpc(PLAYER, "select public.delete_court($1)", [COURT1]));
  });
});

describe("set_court_photo_order (order and cover)", () => {
  const photos: string[] = [];
  beforeAll(async () => {
    for (const n of ["a", "b", "c"]) {
      const r = await db.query<{ id: string }>(
        "insert into public.court_photos (court_id, url, sort_order) values ($1, $2, 0) returning id", [COURT1, `${COURT1}/${n}.jpg`]);
      photos.push(r.rows[0].id);
    }
  });
  const order = (user: string | null, courtId: string, ids: string[]) =>
    rpc(user, "select public.set_court_photo_order($1, $2::uuid[])", [courtId, ids]);

  it("stores the sequence and makes the first photo the cover", async () => {
    await order(ADMIN, COURT1, [photos[2], photos[0], photos[1]]);
    const rows = await db.query<{ id: string; sort_order: number }>(
      "select id, sort_order from public.court_photos where court_id = $1 order by sort_order", [COURT1]);
    expect(rows.rows.map((r) => r.id)).toEqual([photos[2], photos[0], photos[1]]);
    expect((await one<{ image_url: string }>("select image_url from public.courts where id = $1", [COURT1])).image_url).toBe(`${COURT1}/c.jpg`);
  });

  it("rejects ids that are missing, foreign or repeated", async () => {
    await expect(order(ADMIN, COURT1, [photos[0], photos[1]])).rejects.toThrow(/invalid_photos/);
    await expect(order(ADMIN, COURT2, photos)).rejects.toThrow(/invalid_photos/);
    await expect(order(ADMIN, COURT1, [photos[0], photos[0], photos[1]])).rejects.toThrow(/invalid_photos/);
  });

  it("denies players", async () => {
    await expectDenied(order(PLAYER, COURT1, photos));
  });
});

describe("court photo triggers", () => {
  const add = async (court: string, n: string) =>
    (await db.query<{ id: string }>("insert into public.court_photos (court_id, url) values ($1, $2) returning id", [court, n])).rows[0].id;
  const cover = async (court: string) =>
    (await one<{ image_url: string | null }>("select image_url from public.courts where id = $1", [court])).image_url;

  it("appends new photos and the first one becomes the cover", async () => {
    const a = await add(COURT4, "first.jpg");
    const b = await add(COURT4, "second.jpg");
    const rows = await db.query<{ id: string; sort_order: number }>(
      "select id, sort_order from public.court_photos where court_id = $1 order by sort_order", [COURT4]);
    expect(rows.rows.map((r) => r.id)).toEqual([a, b]);
    expect(await cover(COURT4)).toBe("first.jpg");
  });

  it("deleting the cover promotes the next photo, and the last delete clears it", async () => {
    await db.query("delete from public.court_photos where court_id = $1 and url = 'first.jpg'", [COURT4]);
    expect(await cover(COURT4)).toBe("second.jpg");
    await db.query("delete from public.court_photos where court_id = $1", [COURT4]);
    expect(await cover(COURT4)).toBeNull();
  });
});

describe("player and anonymous access to admin data", () => {
  const writes: [string, string][] = [
    ["insert venues", "insert into public.venues (name) values ('Hack') returning id"],
    ["update venues", "update public.venues set name = 'Hack' returning id"],
    ["delete venues", "delete from public.venues returning id"],
    ["insert courts", `insert into public.courts (name, surface_type, hourly_rate) values ('Hack','x',1) returning id`],
    ["update courts", "update public.courts set hourly_rate = 0 returning id"],
    ["delete courts", "delete from public.courts returning id"],
    ["insert court_photos", `insert into public.court_photos (court_id, url) values ('${COURT1}','x') returning id`],
    ["update court_photos", "update public.court_photos set url = 'x' returning id"],
    ["delete court_photos", "delete from public.court_photos returning id"],
    ["insert court_hours", "insert into public.court_hours (court_id, weekday, open_time, close_time) values ('c0000000-0000-4000-8000-0000000000ff', 1, '06:00', '07:00') returning court_id"],
    ["update court_hours", "update public.court_hours set is_closed = true returning court_id"],
    ["delete court_hours", "delete from public.court_hours returning court_id"],
    ["insert court_blocks", `insert into public.court_blocks (court_id, start_time, end_time) values ('${COURT1}', now(), now() + interval '1 hour') returning id`],
    ["update court_blocks", "update public.court_blocks set reason = 'x' returning id"],
    ["delete court_blocks", "delete from public.court_blocks returning id"],
    ["insert open_plays", `insert into public.open_plays (court_id, title, start_time, end_time, max_players) values ('${COURT1}', 'x', now(), now() + interval '1 hour', 4) returning id`],
    ["update open_plays", "update public.open_plays set fee = 0 returning id"],
    ["delete open_plays", "delete from public.open_plays returning id"],
    ["update bookings", "update public.bookings set status = 'approved' returning id"],
    ["delete bookings", "delete from public.bookings returning id"],
    ["update contact_messages", "update public.contact_messages set status = 'read' returning id"],
    ["delete contact_messages", "delete from public.contact_messages returning id"],
  ];

  beforeAll(async () => {
    await book(COURT3, slot(60, 9));
    await createBlock(ADMIN, COURT4, slot(60, 9));
    await rpc(PLAYER, "select public.submit_contact_message('Pat','pat@example.test','Hello there, is the court open?')", []);
  });

  it.each(writes)("player cannot %s", async (_label, sql) => {
    await as(PLAYER, async () => {
      const r = await db.query(sql).catch((e: Error) => {
        expect(e.message).toMatch(/permission denied|row-level security/i);
        return { rows: [] };
      });
      expect(r.rows).toHaveLength(0);
    });
  });

  it.each(writes)("anon cannot %s", async (_label, sql) => {
    await as(null, async () => {
      const r = await db.query(sql).catch((e: Error) => {
        expect(e.message).toMatch(/permission denied|row-level security/i);
        return { rows: [] };
      });
      expect(r.rows).toHaveLength(0);
    });
  });

  it("player sees no blocks, contact messages or other players", async () => {
    await as(PLAYER, async () => {
      expect((await db.query("select 1 from public.court_blocks")).rows).toHaveLength(0);
      expect((await db.query("select 1 from public.contact_messages")).rows).toHaveLength(0);
      expect((await db.query("select 1 from public.profiles where id <> $1", [PLAYER])).rows).toHaveLength(0);
    });
  });

  it("admin sees contact messages and every profile", async () => {
    await as(ADMIN, async () => {
      expect((await db.query("select 1 from public.contact_messages")).rows.length).toBeGreaterThan(0);
      expect((await db.query("select 1 from public.profiles")).rows.length).toBeGreaterThanOrEqual(2);
    });
  });

  it("admin can mark a message read", async () => {
    await as(ADMIN, async () => {
      const r = await db.query("update public.contact_messages set status = 'read' returning id");
      expect(r.rows.length).toBeGreaterThan(0);
    });
  });
});
