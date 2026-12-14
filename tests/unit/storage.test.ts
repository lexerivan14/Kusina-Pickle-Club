import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createDb, expectDenied, type Db } from "../helpers/db";

const PLAYER = "22222222-2222-4222-8222-222222222222";
const ADMIN = "11111111-1111-4111-8111-111111111111";

let db: Db;
beforeAll(async () => {
  db = await createDb({ seed: true });
}, 60_000);
afterAll(async () => {
  await db.close();
});

const put = (user: string | null, bucket: string, name: string) =>
  asUser(db, user, () => db.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, name]));

describe("storage buckets", () => {
  it("creates public avatars (2 MB, images only) and court-photos buckets", async () => {
    const r = await db.query<{ id: string; public: boolean; file_size_limit: string }>(
      "select id, public, file_size_limit from storage.buckets order by id");
    expect(r.rows.map((b) => b.id)).toEqual(["avatars", "court-photos"]);
    expect(r.rows.every((b) => b.public)).toBe(true);
    expect(Number(r.rows[0].file_size_limit)).toBe(2 * 1024 * 1024);
  });
});

describe("avatars policies", () => {
  it("lets a player upload inside their own folder only", async () => {
    await expect(put(PLAYER, "avatars", `${PLAYER}/me.png`)).resolves.toBeTruthy();
    await expectDenied(put(PLAYER, "avatars", `${ADMIN}/me.png`));
    await expectDenied(put(PLAYER, "avatars", "loose.png"));
  });

  it("blocks anon uploads but allows public reads", async () => {
    await expectDenied(put(null, "avatars", `${PLAYER}/x.png`));
    const r = await asUser(db, null, () => db.query("select name from storage.objects where bucket_id = 'avatars'"));
    expect(r.rows.length).toBe(1);
  });
});

describe("court-photos policies", () => {
  it("only admins may write", async () => {
    await expectDenied(put(PLAYER, "court-photos", "c1/a.jpg"));
    await expect(put(ADMIN, "court-photos", "c1/a.jpg")).resolves.toBeTruthy();
  });
});
