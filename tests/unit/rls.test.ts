import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createDb, expectDenied, type Db } from "../helpers/db";

const ALICE = "00000000-0000-4000-8000-0000000000a1";
const BOB = "00000000-0000-4000-8000-0000000000b2";
const ADMIN = "00000000-0000-4000-8000-0000000000ad";
const COURT = "00000000-0000-4000-8000-00000000c001";
const OPEN_PLAY = "00000000-0000-4000-8000-00000000f001";
const ALICE_BOOKING = "00000000-0000-4000-8000-00000000b0a1";
const BOB_BOOKING = "00000000-0000-4000-8000-00000000b0b2";
const ALICE_ENTRY = "00000000-0000-4000-8000-00000000e0a1";
const BOB_ENTRY = "00000000-0000-4000-8000-00000000e0b2";
const ALICE_RECEIPT = "00000000-0000-4000-8000-00000000a0a1";
const BOB_RECEIPT = "00000000-0000-4000-8000-00000000a0b2";

let db: Db;

beforeAll(async () => {
  db = await createDb();
  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${ALICE}', 'alice@example.test', '{"full_name":"Alice"}'),
      ('${BOB}', 'bob@example.test', '{"full_name":"Bob"}'),
      ('${ADMIN}', 'admin@example.test', '{"full_name":"Admin"}');
    update public.profiles set role = 'admin' where id = '${ADMIN}';
    insert into public.courts (id, name, surface_type, hourly_rate, open_time, close_time)
      values ('${COURT}', 'Court 1', 'hard', 400, '06:00', '22:00');
    insert into public.court_blocks (court_id, start_time, end_time, reason, created_by)
      values ('${COURT}', '2030-01-01 00:00+08', '2030-01-01 02:00+08', 'maintenance', '${ADMIN}');
    insert into public.bookings (id, court_id, user_id, start_time, end_time, total_amount) values
      ('${ALICE_BOOKING}', '${COURT}', '${ALICE}', '2030-02-01 08:00+08', '2030-02-01 09:00+08', 400),
      ('${BOB_BOOKING}', '${COURT}', '${BOB}', '2030-02-01 10:00+08', '2030-02-01 11:00+08', 400);
    insert into public.open_plays (id, court_id, title, start_time, end_time, max_players, fee)
      values ('${OPEN_PLAY}', '${COURT}', 'Sunday Open Play', '2030-02-03 08:00+08', '2030-02-03 10:00+08', 12, 150);
    insert into public.open_play_entries (id, open_play_id, user_id, slots_reserved) values
      ('${ALICE_ENTRY}', '${OPEN_PLAY}', '${ALICE}', 1),
      ('${BOB_ENTRY}', '${OPEN_PLAY}', '${BOB}', 2);
    insert into public.receipts (id, reference_code, user_id, booking_id, amount) values
      ('${ALICE_RECEIPT}', 'KPC-A1', '${ALICE}', '${ALICE_BOOKING}', 400),
      ('${BOB_RECEIPT}', 'KPC-B2', '${BOB}', '${BOB_BOOKING}', 400);
    insert into public.receipts (reference_code, user_id, open_play_entry_id, amount)
      values ('KPC-B3', '${BOB}', '${BOB_ENTRY}', 300);
  `);
}, 60_000);

afterAll(async () => {
  await db.close();
});

const ids = (r: { rows: unknown[] }) => (r.rows as { id: string }[]).map((x) => x.id);

describe("schema", () => {
  it("enables RLS on all 11 tables", async () => {
    const r = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r'
       order by relname`,
    );
    expect(r.rows.map((x) => x.relname)).toEqual([
      "bookings",
      "contact_messages",
      "court_blocks",
      "court_hours",
      "court_photos",
      "courts",
      "open_play_entries",
      "open_plays",
      "profiles",
      "receipts",
      "venues",
    ]);
    expect(r.rows.every((x) => x.relrowsecurity)).toBe(true);
  });

  it("auto-creates a player profile on signup and ignores role in user metadata", async () => {
    const id = "00000000-0000-4000-8000-0000000000c3";
    await db.query(
      `insert into auth.users (id, email, raw_user_meta_data)
       values ($1, 'carol@example.test', '{"full_name":"Carol","role":"admin"}')`,
      [id],
    );
    const r = await db.query<{ role: string; full_name: string; email: string }>(
      "select role, full_name, email from public.profiles where id = $1",
      [id],
    );
    expect(r.rows).toEqual([
      { role: "player", full_name: "Carol", email: "carol@example.test" },
    ]);
  });

  it("rejects overlapping pending/approved bookings on one court", async () => {
    await expect(
      db.query(
        `insert into public.bookings (court_id, user_id, start_time, end_time, total_amount)
         values ($1, $2, '2030-02-01 08:30+08', '2030-02-01 09:30+08', 400)`,
        [COURT, BOB],
      ),
    ).rejects.toThrow(/conflicting key|exclusion/i);
  });

  it("allows back-to-back bookings (half-open ranges)", async () => {
    const r = await db.query(
      `insert into public.bookings (court_id, user_id, start_time, end_time, total_amount)
       values ($1, $2, '2030-02-01 09:00+08', '2030-02-01 10:00+08', 400) returning id`,
      [COURT, BOB],
    );
    expect(r.rows).toHaveLength(1);
  });
});

describe("anonymous visitors", () => {
  it.each(["profiles", "bookings", "open_play_entries", "receipts", "court_blocks"])(
    "cannot read %s",
    async (table) => {
      await asUser(db, null, async () => {
        await expectDenied(db.query(`select * from public.${table}`));
      });
    },
  );

  it("can read courts and open plays", async () => {
    await asUser(db, null, async () => {
      expect((await db.query("select id from public.courts")).rows).toHaveLength(1);
      expect((await db.query("select id from public.open_plays")).rows).toHaveLength(1);
    });
  });
});

describe("player self-access only", () => {
  it("reads only own profile", async () => {
    await asUser(db, ALICE, async () => {
      expect(ids(await db.query("select id from public.profiles"))).toEqual([ALICE]);
      expect(
        (await db.query("select id from public.profiles where id = $1", [BOB])).rows,
      ).toEqual([]);
    });
  });

  it("cannot update or delete another player's profile", async () => {
    await asUser(db, ALICE, async () => {
      const u = await db.query(
        "update public.profiles set full_name = 'pwned' where id = $1 returning id",
        [BOB],
      );
      const d = await db.query("delete from public.profiles where id = $1 returning id", [BOB]);
      expect(u.rows).toHaveLength(0);
      expect(d.rows).toHaveLength(0);
    });
    const r = await db.query<{ full_name: string }>(
      "select full_name from public.profiles where id = $1",
      [BOB],
    );
    expect(r.rows[0].full_name).toBe("Bob");
  });

  it("can update own name but cannot promote self to admin", async () => {
    await asUser(db, ALICE, async () => {
      const ok = await db.query(
        "update public.profiles set full_name = 'Alice B' where id = $1 returning id",
        [ALICE],
      );
      expect(ok.rows).toHaveLength(1);
      await expectDenied(
        db.query("update public.profiles set role = 'admin' where id = $1", [ALICE]),
      );
    });
    const r = await db.query<{ role: string }>(
      "select role from public.profiles where id = $1",
      [ALICE],
    );
    expect(r.rows[0].role).toBe("player");
  });

  it.each([
    ["bookings", ALICE_BOOKING, BOB_BOOKING, "status = 'approved'"],
    ["open_play_entries", ALICE_ENTRY, BOB_ENTRY, "slots_reserved = 4"],
    ["receipts", ALICE_RECEIPT, BOB_RECEIPT, "amount = 1"],
  ])(
    "%s: reads own rows only, cannot update or delete others",
    async (table, own, other, setClause) => {
      await asUser(db, ALICE, async () => {
        const seen = ids(await db.query(`select id from public.${table}`));
        expect(seen).toContain(own);
        expect(seen).not.toContain(other);

        const u = await db.query(
          `update public.${table} set ${setClause} where id = $1 returning id`,
          [other],
        );
        const d = await db.query(`delete from public.${table} where id = $1 returning id`, [
          other,
        ]);
        expect(u.rows).toHaveLength(0);
        expect(d.rows).toHaveLength(0);
      });
      const still = await db.query(`select id from public.${table} where id = $1`, [other]);
      expect(still.rows).toHaveLength(1);
    },
  );

  it("cannot write bookings, entries or receipts directly (RPCs only)", async () => {
    await asUser(db, ALICE, async () => {
      await expectDenied(
        db.query(
          `insert into public.bookings (court_id, user_id, start_time, end_time, total_amount)
           values ($1, $2, '2031-01-01 08:00+08', '2031-01-01 09:00+08', 1)`,
          [COURT, ALICE],
        ),
      );
      await expectDenied(
        db.query("insert into public.open_play_entries (open_play_id, user_id) values ($1, $2)", [
          OPEN_PLAY,
          ALICE,
        ]),
      );
      await expectDenied(
        db.query(
          "insert into public.receipts (reference_code, user_id, amount) values ('X', $1, 1)",
          [ALICE],
        ),
      );
      const own = await db.query(
        "update public.bookings set total_amount = 0 where id = $1 returning id",
        [ALICE_BOOKING],
      );
      expect(own.rows).toHaveLength(0);
    });
  });

  it("cannot manage courts, open plays or read court blocks", async () => {
    await asUser(db, ALICE, async () => {
      await expectDenied(
        db.query(
          "insert into public.courts (name, surface_type, hourly_rate, open_time, close_time) values ('x','x',1,'06:00','22:00')",
        ),
      );
      expect(
        (await db.query("update public.courts set hourly_rate = 1 returning id")).rows,
      ).toHaveLength(0);
      expect((await db.query("delete from public.open_plays returning id")).rows).toHaveLength(0);
      expect((await db.query("select id from public.court_blocks")).rows).toHaveLength(0);
    });
  });
});

describe("admin full management", () => {
  it("reads every row", async () => {
    await asUser(db, ADMIN, async () => {
      expect((await db.query("select id from public.profiles")).rows.length).toBeGreaterThanOrEqual(3);
      expect(ids(await db.query("select id from public.bookings"))).toEqual(
        expect.arrayContaining([ALICE_BOOKING, BOB_BOOKING]),
      );
      expect(ids(await db.query("select id from public.open_play_entries"))).toEqual(
        expect.arrayContaining([ALICE_ENTRY, BOB_ENTRY]),
      );
      expect(ids(await db.query("select id from public.receipts"))).toEqual(
        expect.arrayContaining([ALICE_RECEIPT, BOB_RECEIPT]),
      );
      expect((await db.query("select id from public.court_blocks")).rows).toHaveLength(1);
    });
  });

  it("updates bookings and roles, manages courts", async () => {
    await asUser(db, ADMIN, async () => {
      const u = await db.query(
        "update public.bookings set status = 'approved' where id = $1 returning id",
        [BOB_BOOKING],
      );
      expect(u.rows).toHaveLength(1);
      const p = await db.query(
        "update public.profiles set role = 'admin' where id = $1 returning id",
        [BOB],
      );
      expect(p.rows).toHaveLength(1);
      const c = await db.query(
        "insert into public.courts (name, surface_type, hourly_rate, open_time, close_time) values ('Court 2','hard',450,'06:00','22:00') returning id",
      );
      expect(c.rows).toHaveLength(1);
    });
    await db.query("update public.profiles set role = 'player' where id = $1", [BOB]);
  });
});
