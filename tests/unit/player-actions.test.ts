import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
const rpc = vi.fn();
const upload = vi.fn();
const remove = vi.fn();
const eq = vi.fn();
const update = vi.fn(() => ({ eq }));
const single = vi.fn();
const client = {
  auth: { getClaims },
  rpc,
  from: () => ({ update, select: () => ({ eq: () => ({ single }) }) }),
  storage: { from: () => ({ upload, remove }) },
};

vi.mock("@/lib/supabase/server", () => ({ createClient: async () => client }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { bookCourt, cancelBooking } from "@/actions/bookings";
import { joinOpenPlay, leaveOpenPlay } from "@/actions/open-play";
import { submitContact } from "@/actions/contact";
import { updateAvatar, updateProfile } from "@/actions/profile";
import { rpcErrorMessage } from "@/lib/rpc-errors";

const uuid = "c0000000-0000-4000-8000-000000000001";
const form = (o: Record<string, string | Blob>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const signedIn = () => getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } }, error: null });

beforeEach(() => {
  for (const fn of [getClaims, rpc, upload, remove, eq, single]) fn.mockReset();
  update.mockClear();
  eq.mockResolvedValue({ error: null });
  single.mockResolvedValue({ data: { avatar_url: null }, error: null });
});

describe("rpcErrorMessage", () => {
  it.each([
    ["slot_unavailable", /taken/i],
    ["outside_hours", /opening hours/i],
    ["not_enough_spots", /spots/i],
    ["already_joined", /already/i],
    ["in_the_past", /past/i],
  ])("maps %s", (code, re) => expect(rpcErrorMessage(`Error: ${code}`)).toMatch(re));
  it("hides unknown database errors", () =>
    expect(rpcErrorMessage('relation "secret" does not exist')).toBe("Something went wrong. Please try again."));
});

describe("bookCourt", () => {
  const input = { courtId: uuid, start: "2030-01-02T10:00:00+08:00", end: "2030-01-02T12:00:00+08:00" };

  it("rejects invalid input before touching the database", async () => {
    signedIn();
    const r = await bookCourt({}, form({ ...input, end: input.start }));
    expect(r.error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("sends visitors to log in", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    await expect(bookCourt({}, form(input))).rejects.toThrow(/REDIRECT:\/login/);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("calls book_court and redirects to /bookings", async () => {
    signedIn();
    rpc.mockResolvedValue({ data: "b1", error: null });
    await expect(bookCourt({}, form(input))).rejects.toThrow("REDIRECT:/bookings");
    expect(rpc).toHaveBeenCalledWith("book_court", {
      p_court_id: uuid,
      p_start: input.start,
      p_end: input.end,
    });
  });

  it("returns a friendly message when the slot was just taken", async () => {
    signedIn();
    rpc.mockResolvedValue({ data: null, error: { message: "slot_unavailable" } });
    expect((await bookCourt({}, form(input))).error).toMatch(/taken/i);
  });
});

describe("cancelBooking", () => {
  it("calls cancel_booking for a valid id", async () => {
    signedIn();
    rpc.mockResolvedValue({ error: null });
    expect((await cancelBooking({}, form({ id: uuid }))).error).toBeUndefined();
    expect(rpc).toHaveBeenCalledWith("cancel_booking", { p_booking_id: uuid });
  });
  it("rejects a bad id", async () => {
    signedIn();
    expect((await cancelBooking({}, form({ id: "x" }))).error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("joinOpenPlay / leaveOpenPlay", () => {
  it.each(["0", "5", "abc"])("rejects %s slots without calling the database", async (slots) => {
    signedIn();
    expect((await joinOpenPlay({}, form({ openPlayId: uuid, slots }))).error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("joins with the chosen slots", async () => {
    signedIn();
    rpc.mockResolvedValue({ data: "e1", error: null });
    const r = await joinOpenPlay({}, form({ openPlayId: uuid, slots: "3" }));
    expect(r.error).toBeUndefined();
    expect(rpc).toHaveBeenCalledWith("join_open_play", { p_open_play_id: uuid, p_slots: 3 });
  });

  it("explains a full session", async () => {
    signedIn();
    rpc.mockResolvedValue({ data: null, error: { message: "not_enough_spots" } });
    expect((await joinOpenPlay({}, form({ openPlayId: uuid, slots: "2" }))).error).toMatch(/spots/i);
  });

  it("leaves by entry id", async () => {
    signedIn();
    rpc.mockResolvedValue({ error: null });
    await leaveOpenPlay({}, form({ id: uuid }));
    expect(rpc).toHaveBeenCalledWith("leave_open_play", { p_entry_id: uuid });
  });
});

describe("submitContact", () => {
  const ok = { name: "Ana", email: "ana@example.com", message: "Do you rent paddles?" };
  it("works for anonymous visitors", async () => {
    rpc.mockResolvedValue({ data: "m1", error: null });
    const r = await submitContact({}, form(ok));
    expect(r.message).toMatch(/thanks/i);
    expect(rpc).toHaveBeenCalledWith("submit_contact_message", {
      p_name: "Ana",
      p_email: "ana@example.com",
      p_message: "Do you rent paddles?",
    });
  });
  it("rejects a short message", async () => {
    expect((await submitContact({}, form({ ...ok, message: "hi" }))).error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("updateProfile", () => {
  it("saves the trimmed name for the signed-in user", async () => {
    signedIn();
    const r = await updateProfile({}, form({ fullName: " Ben " }));
    expect(r.message).toBe("Profile saved.");
    expect(update).toHaveBeenCalledWith({ full_name: "Ben" });
    expect(eq).toHaveBeenCalledWith("id", "u1");
  });
  it("rejects a blank name", async () => {
    signedIn();
    expect((await updateProfile({}, form({ fullName: "  " }))).error).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
  });
});

describe("updateAvatar", () => {
  const file = (type: string, bytes = 10) => new File([new Uint8Array(bytes)], "a", { type });

  it("rejects non-images and oversized files before uploading", async () => {
    signedIn();
    expect((await updateAvatar({}, form({ avatar: file("text/html") }))).error).toBeTruthy();
    expect((await updateAvatar({}, form({ avatar: file("image/png", 2 * 1024 * 1024 + 1) }))).error).toBeTruthy();
    expect(upload).not.toHaveBeenCalled();
  });

  it("uploads into the user's own folder and stores the path", async () => {
    signedIn();
    upload.mockResolvedValue({ error: null });
    const r = await updateAvatar({}, form({ avatar: file("image/png") }));
    expect(r.message).toBe("Photo updated.");
    const path = upload.mock.calls[0][0] as string;
    expect(path).toMatch(/^u1\/\d+\.png$/);
    expect(update).toHaveBeenCalledWith({ avatar_url: path });
  });

  it("does not update the profile when the upload fails", async () => {
    signedIn();
    upload.mockResolvedValue({ error: { message: "boom" } });
    expect((await updateAvatar({}, form({ avatar: file("image/png") }))).error).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
  });
});
