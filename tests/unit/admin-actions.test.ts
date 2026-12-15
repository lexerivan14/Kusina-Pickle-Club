import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
const single = vi.fn();
const rpc = vi.fn();
const upload = vi.fn();
const remove = vi.fn();
const insert = vi.fn();
const upsert = vi.fn();
const del = vi.fn();
const update = vi.fn();
const eq = vi.fn();

const chain = () => ({
  eq,
  select: () => ({ eq: () => ({ single }) }),
});
const client = {
  auth: { getClaims },
  rpc,
  from: () => ({
    select: () => ({ eq: () => ({ single }) }),
    insert,
    upsert,
    delete: () => chain(),
    update: (v: unknown) => {
      update(v);
      return chain();
    },
  }),
  storage: { from: () => ({ upload, remove }) },
};

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => client }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { decideBooking } from "@/actions/admin-bookings";
import { createBlock, removeBlock } from "@/actions/admin-blocks";
import { cancelOpenPlay, saveOpenPlay } from "@/actions/admin-open-plays";
import { deleteCourt, saveCourt, saveCourtHours, saveVenue, setPhotoOrder, uploadCourtPhoto } from "@/actions/admin-courts";
import { markMessageRead } from "@/actions/admin-inbox";

const uuid = "c0000000-0000-4000-8000-000000000001";
const form = (o: Record<string, string | Blob>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const asRole = (role: "admin" | "player" | null) => {
  getClaims.mockResolvedValue(role ? { data: { claims: { sub: "u1", email: "u@x.test" } }, error: null } : { data: null, error: null });
  single.mockResolvedValue(role ? { data: { role }, error: null } : { data: null, error: null });
};

beforeEach(() => {
  for (const fn of [getClaims, single, rpc, upload, remove, insert, upsert, del, update, eq]) fn.mockReset();
  rpc.mockResolvedValue({ data: uuid, error: null });
  insert.mockResolvedValue({ error: null });
  upsert.mockResolvedValue({ error: null });
  eq.mockResolvedValue({ error: null });
  upload.mockResolvedValue({ error: null });
});

const calls: [string, () => Promise<unknown>][] = [
  ["decideBooking", () => decideBooking({}, form({ bookingId: uuid, decision: "approve", note: "" }))],
  ["createBlock", () => createBlock({}, form({ courtId: uuid, start: "2030-03-01T08:00", end: "2030-03-01T10:00", reason: "" }))],
  ["removeBlock", () => removeBlock({}, form({ id: uuid }))],
  ["saveOpenPlay", () => saveOpenPlay({}, form({ courtId: uuid, title: "T", date: "2030-03-01", startTime: "08:00", endTime: "10:00", maxPlayers: "8", fee: "0" }))],
  ["cancelOpenPlay", () => cancelOpenPlay({}, form({ id: uuid }))],
  ["saveVenue", () => saveVenue({}, form({ name: "V", address: "", description: "" }))],
  ["saveCourt", () => saveCourt({}, form({ venueId: uuid, name: "C", surfaceType: "hard", hourlyRate: "100", status: "active", description: "" }))],
  ["deleteCourt", () => deleteCourt({}, form({ id: uuid }))],
  ["saveCourtHours", () => saveCourtHours({}, form({ courtId: uuid }))],
  ["setPhotoOrder", () => setPhotoOrder({}, form({ courtId: uuid, photoIds: uuid }))],
  ["uploadCourtPhoto", () => uploadCourtPhoto({}, form({ courtId: uuid, photo: new File(["x"], "a.png", { type: "image/png" }) }))],
  ["markMessageRead", () => markMessageRead({}, form({ id: uuid }))],
];

describe("every admin action is guarded server-side", () => {
  it.each(calls)("%s redirects visitors to /login", async (_n, run) => {
    asRole(null);
    await expect(run()).rejects.toThrow("REDIRECT:/login");
    expect(rpc).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
  });

  it.each(calls)("%s redirects players away and never reaches the database", async (_n, run) => {
    asRole("player");
    await expect(run()).rejects.toThrow("REDIRECT:/dashboard");
    expect(rpc).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});

describe("admin actions", () => {
  beforeEach(() => asRole("admin"));

  it("decideBooking calls decide_booking with the note", async () => {
    const r = await decideBooking({}, form({ bookingId: uuid, decision: "reject", note: "Full" }));
    expect(rpc).toHaveBeenCalledWith("decide_booking", { p_booking_id: uuid, p_decision: "reject", p_note: "Full" });
    expect(r.message).toBeTruthy();
  });

  it("decideBooking validates before the database (reject needs a note)", async () => {
    const r = await decideBooking({}, form({ bookingId: uuid, decision: "reject", note: "" }));
    expect(r.error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("decideBooking maps a conflict to a friendly message", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "slot_unavailable" } });
    const r = await decideBooking({}, form({ bookingId: uuid, decision: "approve", note: "" }));
    expect(r.error).toMatch(/overlaps|taken|blocked/i);
  });

  it("createBlock sends Manila instants to the RPC", async () => {
    await createBlock({}, form({ courtId: uuid, start: "2030-03-01T08:00", end: "2030-03-01T10:00", reason: "Paint" }));
    expect(rpc).toHaveBeenCalledWith("create_court_block", {
      p_court_id: uuid, p_start: "2030-03-01T00:00:00.000Z", p_end: "2030-03-01T02:00:00.000Z", p_reason: "Paint",
    });
  });

  it("createBlock rejects a reversed range without calling the RPC", async () => {
    const r = await createBlock({}, form({ courtId: uuid, start: "2030-03-01T10:00", end: "2030-03-01T08:00", reason: "" }));
    expect(r.error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("saveOpenPlay calls save_open_play and cancelOpenPlay calls cancel_open_play", async () => {
    await saveOpenPlay({}, form({ courtId: uuid, title: "T", date: "2030-03-01", startTime: "08:00", endTime: "10:00", maxPlayers: "8", fee: "50" }));
    expect(rpc).toHaveBeenCalledWith("save_open_play", expect.objectContaining({ p_id: null, p_court_id: uuid, p_max_players: 8, p_fee: 50 }));
    await cancelOpenPlay({}, form({ id: uuid }));
    expect(rpc).toHaveBeenCalledWith("cancel_open_play", { p_id: uuid });
  });

  it("uploadCourtPhoto rejects non-images before Storage", async () => {
    const r = await uploadCourtPhoto({}, form({ courtId: uuid, photo: new File(["x"], "a.pdf", { type: "application/pdf" }) }));
    expect(r.error).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
  });

  it("uploadCourtPhoto rejects files over 4 MB", async () => {
    const big = new File([new Uint8Array(4 * 1024 * 1024 + 1)], "a.png", { type: "image/png" });
    const r = await uploadCourtPhoto({}, form({ courtId: uuid, photo: big }));
    expect(r.error).toMatch(/4 MB/);
    expect(upload).not.toHaveBeenCalled();
  });

  it("uploadCourtPhoto stores the file under the court folder and records it", async () => {
    await uploadCourtPhoto({}, form({ courtId: uuid, photo: new File(["x"], "a.png", { type: "image/png" }) }));
    expect(upload.mock.calls[0][0]).toMatch(new RegExp(`^${uuid}/.+\\.png$`));
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ court_id: uuid }));
  });

  it("setPhotoOrder passes the ordered ids to the RPC", async () => {
    await setPhotoOrder({}, form({ courtId: uuid, photoIds: `${uuid},c0000000-0000-4000-8000-000000000002` }));
    expect(rpc).toHaveBeenCalledWith("set_court_photo_order", {
      p_court_id: uuid, p_photo_ids: [uuid, "c0000000-0000-4000-8000-000000000002"],
    });
  });

  it("saveCourtHours upserts all 7 weekdays", async () => {
    const f = new FormData();
    f.set("courtId", uuid);
    for (let d = 0; d < 7; d++) {
      f.set(`open_${d}`, "06:00");
      f.set(`close_${d}`, "22:00");
      if (d === 0) f.set("closed_0", "on");
    }
    await saveCourtHours({}, f);
    const rows = upsert.mock.calls[0][0] as { weekday: number; is_closed: boolean }[];
    expect(rows).toHaveLength(7);
    expect(rows.find((r) => r.weekday === 0)?.is_closed).toBe(true);
    expect(rows.find((r) => r.weekday === 1)?.is_closed).toBe(false);
  });

  it("saveCourtHours stores a valid range for closed days (DB requires close > open)", async () => {
    const f = new FormData();
    f.set("courtId", uuid);
    for (let d = 0; d < 7; d++) {
      f.set(`open_${d}`, d === 0 ? "00:00" : "06:00");
      f.set(`close_${d}`, d === 0 ? "00:00" : "22:00");
      if (d === 0) f.set("closed_0", "on");
    }
    await saveCourtHours({}, f);
    const sunday = (upsert.mock.calls[0][0] as { weekday: number; open_time: string; close_time: string }[])[0];
    expect(sunday.close_time > sunday.open_time).toBe(true);
  });

  it("deleteCourt calls delete_court and maps court_in_use", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "court_in_use" } });
    const r = await deleteCourt({}, form({ id: uuid }));
    expect(rpc).toHaveBeenCalledWith("delete_court", { p_id: uuid });
    expect(r.error).toMatch(/upcoming/i);
  });
});
