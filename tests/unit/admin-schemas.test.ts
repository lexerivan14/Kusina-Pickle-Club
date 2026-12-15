import { describe, expect, it } from "vitest";
import {
  bookingDecisionSchema,
  courtBlockSchema,
  courtHoursSchema,
  courtPhotoOrderSchema,
  courtSchema,
  openPlaySchema,
  venueSchema,
} from "@/lib/schemas/admin";

const uuid = "c0000000-0000-4000-8000-000000000001";
const uuid2 = "c0000000-0000-4000-8000-000000000002";
const messageOf = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.success ? "" : r.error!.issues[0].message;

describe("venueSchema", () => {
  it("accepts a venue and trims the name", () => {
    const r = venueSchema.parse({ name: "  Main Hall ", address: "1 Rizal St", description: "" });
    expect(r.name).toBe("Main Hall");
  });
  it.each([
    ["empty name", { name: " ", address: "", description: "" }],
    ["name over 100 chars", { name: "x".repeat(101), address: "", description: "" }],
    ["description over 1000 chars", { name: "A", address: "", description: "x".repeat(1001) }],
  ])("rejects %s", (_l, input) => expect(venueSchema.safeParse(input).success).toBe(false));
});

describe("courtSchema", () => {
  const ok = { venueId: uuid, name: "Court 9", surfaceType: "Hard court", hourlyRate: "450", status: "active", description: "" };
  it("coerces the hourly rate from form text", () => expect(courtSchema.parse(ok).hourlyRate).toBe(450));
  it.each([
    ["negative rate", { ...ok, hourlyRate: "-1" }],
    ["non-numeric rate", { ...ok, hourlyRate: "abc" }],
    ["unknown status", { ...ok, status: "closed" }],
    ["bad venue id", { ...ok, venueId: "nope" }],
    ["blank surface", { ...ok, surfaceType: " " }],
  ])("rejects %s", (_l, input) => expect(courtSchema.safeParse(input).success).toBe(false));
  it("accepts maintenance status", () => expect(courtSchema.safeParse({ ...ok, status: "maintenance" }).success).toBe(true));
});

describe("courtHoursSchema (7 weekdays)", () => {
  const week = Array.from({ length: 7 }, (_, weekday) => ({ weekday, openTime: "06:00", closeTime: "22:00", isClosed: false }));
  it("accepts a full week", () => expect(courtHoursSchema.safeParse(week).success).toBe(true));
  it("accepts a closed day with any times", () => {
    const w = week.map((d) => (d.weekday === 0 ? { ...d, isClosed: true, openTime: "00:00", closeTime: "00:00" } : d));
    expect(courtHoursSchema.safeParse(w).success).toBe(true);
  });
  it("rejects fewer than 7 days", () => expect(courtHoursSchema.safeParse(week.slice(0, 6)).success).toBe(false));
  it("rejects a duplicate weekday", () => {
    const w = week.map((d) => (d.weekday === 6 ? { ...d, weekday: 5 } : d));
    expect(courtHoursSchema.safeParse(w).success).toBe(false);
  });
  it("rejects weekday outside 0-6", () => {
    const w = week.map((d) => (d.weekday === 6 ? { ...d, weekday: 7 } : d));
    expect(courtHoursSchema.safeParse(w).success).toBe(false);
  });
  it("rejects close at or before open on an open day", () => {
    const w = week.map((d) => (d.weekday === 2 ? { ...d, openTime: "10:00", closeTime: "10:00" } : d));
    expect(messageOf(courtHoursSchema.safeParse(w))).toMatch(/after/i);
  });
  it("rejects malformed times", () => {
    const w = week.map((d) => (d.weekday === 1 ? { ...d, openTime: "6am" } : d));
    expect(courtHoursSchema.safeParse(w).success).toBe(false);
  });
});

describe("courtPhotoOrderSchema (ordering and cover)", () => {
  it("accepts an ordered list of photo ids", () =>
    expect(courtPhotoOrderSchema.safeParse({ courtId: uuid, photoIds: [uuid, uuid2] }).success).toBe(true));
  it("rejects an empty list", () => expect(courtPhotoOrderSchema.safeParse({ courtId: uuid, photoIds: [] }).success).toBe(false));
  it("rejects duplicate photo ids", () =>
    expect(courtPhotoOrderSchema.safeParse({ courtId: uuid, photoIds: [uuid, uuid] }).success).toBe(false));
  it("rejects non-uuid photo ids", () =>
    expect(courtPhotoOrderSchema.safeParse({ courtId: uuid, photoIds: ["x"] }).success).toBe(false));
});

describe("bookingDecisionSchema", () => {
  it("approve works without a note", () =>
    expect(bookingDecisionSchema.safeParse({ bookingId: uuid, decision: "approve", note: "" }).success).toBe(true));
  it("approve keeps an optional note trimmed", () =>
    expect(bookingDecisionSchema.parse({ bookingId: uuid, decision: "approve", note: " ok " }).note).toBe("ok"));
  it("reject requires a note", () =>
    expect(messageOf(bookingDecisionSchema.safeParse({ bookingId: uuid, decision: "reject", note: "  " }))).toMatch(/reason|note/i));
  it("reject with a note passes", () =>
    expect(bookingDecisionSchema.safeParse({ bookingId: uuid, decision: "reject", note: "Court flooded" }).success).toBe(true));
  it("rejects notes over 500 chars", () =>
    expect(bookingDecisionSchema.safeParse({ bookingId: uuid, decision: "approve", note: "x".repeat(501) }).success).toBe(false));
  it("rejects unknown decisions", () =>
    expect(bookingDecisionSchema.safeParse({ bookingId: uuid, decision: "cancel", note: "" }).success).toBe(false));
});

describe("openPlaySchema", () => {
  const ok = {
    courtId: uuid, title: "Friday Night", date: "2030-03-01", startTime: "18:00", endTime: "20:00",
    maxPlayers: "12", fee: "150",
  };
  it("builds Manila ISO instants", () => {
    const r = openPlaySchema.parse(ok);
    expect(r.start).toBe("2030-03-01T10:00:00.000Z");
    expect(r.end).toBe("2030-03-01T12:00:00.000Z");
    expect(r.maxPlayers).toBe(12);
    expect(r.fee).toBe(150);
  });
  it("accepts an optional id for edits", () => expect(openPlaySchema.safeParse({ ...ok, id: uuid }).success).toBe(true));
  it("rejects end at or before start", () =>
    expect(messageOf(openPlaySchema.safeParse({ ...ok, endTime: "18:00" }))).toMatch(/after/i));
  it.each([
    ["zero capacity", { maxPlayers: "0" }],
    ["fractional capacity", { maxPlayers: "2.5" }],
    ["negative fee", { fee: "-5" }],
    ["blank title", { title: " " }],
    ["bad date", { date: "03/01/2030" }],
  ])("rejects %s", (_l, patch) => expect(openPlaySchema.safeParse({ ...ok, ...patch }).success).toBe(false));
  it("allows a free session", () => expect(openPlaySchema.parse({ ...ok, fee: "0" }).fee).toBe(0));
});

describe("courtBlockSchema", () => {
  const ok = { courtId: uuid, start: "2030-03-01T08:00", end: "2030-03-01T10:00", reason: "Resurfacing" };
  it("interprets local times as Manila", () => {
    const r = courtBlockSchema.parse(ok);
    expect(r.start).toBe("2030-03-01T00:00:00.000Z");
    expect(r.end).toBe("2030-03-01T02:00:00.000Z");
  });
  it("allows a blank reason", () => expect(courtBlockSchema.safeParse({ ...ok, reason: "" }).success).toBe(true));
  it("rejects end at or before start", () =>
    expect(messageOf(courtBlockSchema.safeParse({ ...ok, end: ok.start }))).toMatch(/after/i));
  it("rejects malformed datetimes", () => expect(courtBlockSchema.safeParse({ ...ok, start: "tomorrow" }).success).toBe(false));
  it("rejects reasons over 200 chars", () => expect(courtBlockSchema.safeParse({ ...ok, reason: "x".repeat(201) }).success).toBe(false));
});
