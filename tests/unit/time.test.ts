import { describe, expect, it } from "vitest";
import {
  hoursBetween,
  hourlySlots,
  isWithinOperatingHours,
  manilaDate,
  manilaWeekday,
  overlaps,
  slotStatus,
  toManilaDate,
} from "@/lib/time";

const d = (s: string) => new Date(s);

describe("overlaps (half-open [start, end))", () => {
  const a = { start: d("2030-01-01T10:00:00+08:00"), end: d("2030-01-01T11:00:00+08:00") };

  it("detects partial and full overlap", () => {
    expect(overlaps(a, { start: d("2030-01-01T10:30:00+08:00"), end: d("2030-01-01T11:30:00+08:00") })).toBe(true);
    expect(overlaps(a, a)).toBe(true);
    expect(overlaps(a, { start: d("2030-01-01T09:00:00+08:00"), end: d("2030-01-01T12:00:00+08:00") })).toBe(true);
  });

  it("allows back-to-back ranges", () => {
    expect(overlaps(a, { start: a.end, end: d("2030-01-01T12:00:00+08:00") })).toBe(false);
    expect(overlaps(a, { start: d("2030-01-01T09:00:00+08:00"), end: a.start })).toBe(false);
  });

  it("is false for disjoint ranges", () => {
    expect(overlaps(a, { start: d("2030-01-02T10:00:00+08:00"), end: d("2030-01-02T11:00:00+08:00") })).toBe(false);
  });
});

describe("Manila date helpers", () => {
  it("formats a date in Asia/Manila, not UTC", () => {
    // 2030-01-01 17:00 UTC is already Jan 2 in Manila.
    expect(manilaDate(d("2030-01-01T17:00:00Z"))).toBe("2030-01-02");
    expect(manilaDate(d("2030-01-01T15:59:00Z"))).toBe("2030-01-01");
  });

  it("builds an instant from a Manila date and time", () => {
    expect(toManilaDate("2030-01-02", "06:00").toISOString()).toBe("2030-01-01T22:00:00.000Z");
  });

  it("returns the weekday (0 = Sunday) of a calendar date", () => {
    expect(manilaWeekday("2030-01-06")).toBe(0);
    expect(manilaWeekday("2030-01-07")).toBe(1);
  });
});

describe("hourlySlots", () => {
  it("returns one slot per hour in [open, close)", () => {
    const slots = hourlySlots("2030-01-02", "06:00", "22:00");
    expect(slots).toHaveLength(16);
    expect(slots[0].start.toISOString()).toBe("2030-01-01T22:00:00.000Z");
    expect(slots[15].end.toISOString()).toBe("2030-01-02T14:00:00.000Z");
  });

  it("makes the last slot end exactly at closing", () => {
    const slots = hourlySlots("2030-01-02", "08:00", "10:00");
    expect(slots.map((s) => hoursBetween(s))).toEqual([1, 1]);
  });

  it("returns nothing when closed (open >= close)", () => {
    expect(hourlySlots("2030-01-02", "10:00", "10:00")).toEqual([]);
  });
});

describe("isWithinOperatingHours", () => {
  const range = (s: string, e: string) => ({ start: d(s), end: d(e) });

  it("accepts a range inside opening hours, including touching the edges", () => {
    expect(isWithinOperatingHours(range("2030-01-02T06:00:00+08:00", "2030-01-02T07:00:00+08:00"), "06:00", "22:00")).toBe(true);
    expect(isWithinOperatingHours(range("2030-01-02T21:00:00+08:00", "2030-01-02T22:00:00+08:00"), "06:00", "22:00")).toBe(true);
  });

  it("rejects ranges starting early or ending late", () => {
    expect(isWithinOperatingHours(range("2030-01-02T05:00:00+08:00", "2030-01-02T07:00:00+08:00"), "06:00", "22:00")).toBe(false);
    expect(isWithinOperatingHours(range("2030-01-02T21:00:00+08:00", "2030-01-02T23:00:00+08:00"), "06:00", "22:00")).toBe(false);
  });

  it("rejects ranges that cross midnight", () => {
    expect(isWithinOperatingHours(range("2030-01-02T21:00:00+08:00", "2030-01-03T07:00:00+08:00"), "06:00", "22:00")).toBe(false);
  });
});

describe("slotStatus", () => {
  const slot = { start: d("2030-01-02T10:00:00+08:00"), end: d("2030-01-02T11:00:00+08:00") };

  it("is busy when any busy range overlaps", () => {
    expect(slotStatus(slot, [{ start: d("2030-01-02T10:30:00+08:00"), end: d("2030-01-02T12:00:00+08:00") }])).toBe("busy");
  });

  it("is free when busy ranges only touch the slot", () => {
    expect(slotStatus(slot, [{ start: d("2030-01-02T11:00:00+08:00"), end: d("2030-01-02T12:00:00+08:00") }])).toBe("free");
    expect(slotStatus(slot, [])).toBe("free");
  });

  it("is past when the slot already started", () => {
    expect(slotStatus(slot, [], d("2030-01-02T10:00:00+08:00"))).toBe("past");
    expect(slotStatus(slot, [], d("2030-01-02T09:59:00+08:00"))).toBe("free");
  });
});
