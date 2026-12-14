import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, readSql, type Db } from "../helpers/db";

let db: Db;
beforeAll(async () => {
  db = await createDb({ seed: true });
}, 60_000);
afterAll(async () => {
  await db.close();
});

describe("seed.sql", () => {
  it("creates 4 courts and 2 open play sessions", async () => {
    expect((await db.query("select 1 from public.courts")).rows).toHaveLength(4);
    expect((await db.query("select 1 from public.open_plays")).rows).toHaveLength(2);
  });

  it("creates one admin and one player via the signup trigger", async () => {
    const r = await db.query<{ role: string; n: number }>(
      "select role, count(*)::int as n from public.profiles group by role order by role",
    );
    expect(r.rows).toEqual([
      { role: "admin", n: 1 },
      { role: "player", n: 1 },
    ]);
  });

  it("is safe to run twice", async () => {
    await db.exec(readSql("supabase/seed.sql"));
    expect((await db.query("select 1 from public.courts")).rows).toHaveLength(4);
    expect((await db.query("select 1 from public.open_plays")).rows).toHaveLength(2);
    expect((await db.query("select 1 from public.profiles")).rows).toHaveLength(2);
  });
});
