import { describe, expect, it } from "vitest";
import { signInSchema, signUpSchema } from "@/lib/auth/schemas";
import {
  avatarFileSchema,
  bookingSlotSchema,
  contactSchema,
  idSchema,
  openPlayJoinSchema,
  profileUpdateSchema,
} from "@/lib/schemas/player";

const uuid = "c0000000-0000-4000-8000-000000000001";

describe("signUpSchema", () => {
  const ok = { fullName: "  Ana Reyes ", email: "ana@example.com", password: "longenough" };
  it("trims the name", () => expect(signUpSchema.parse(ok).fullName).toBe("Ana Reyes"));
  it.each([
    { ...ok, fullName: "   " },
    { ...ok, email: "nope" },
    { ...ok, password: "short" },
    { ...ok, password: "x".repeat(73) },
  ])("rejects %j", (bad) => expect(signUpSchema.safeParse(bad).success).toBe(false));
});

describe("signInSchema", () => {
  it("accepts email + password", () =>
    expect(signInSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true));
  it("rejects empty password and bad email", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "a", password: "x" }).success).toBe(false);
  });
});

describe("profileUpdateSchema", () => {
  it("trims and accepts a name", () =>
    expect(profileUpdateSchema.parse({ fullName: " Ben " }).fullName).toBe("Ben"));
  it("rejects blank and over-long names", () => {
    expect(profileUpdateSchema.safeParse({ fullName: " " }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ fullName: "x".repeat(101) }).success).toBe(false);
  });
});

describe("avatarFileSchema", () => {
  it.each(["image/png", "image/jpeg", "image/webp"])("accepts %s", (type) =>
    expect(avatarFileSchema.safeParse({ type, size: 1000 }).success).toBe(true));
  it("rejects other types, empty and oversized files", () => {
    expect(avatarFileSchema.safeParse({ type: "image/svg+xml", size: 1000 }).success).toBe(false);
    expect(avatarFileSchema.safeParse({ type: "image/png", size: 0 }).success).toBe(false);
    expect(avatarFileSchema.safeParse({ type: "image/png", size: 2 * 1024 * 1024 + 1 }).success).toBe(false);
    expect(avatarFileSchema.safeParse({ type: "image/png", size: 2 * 1024 * 1024 }).success).toBe(true);
  });
});

describe("bookingSlotSchema", () => {
  const base = {
    courtId: uuid,
    start: "2030-01-02T10:00:00+08:00",
    end: "2030-01-02T12:00:00+08:00",
  };
  it("accepts a whole-hour 2h slot", () => expect(bookingSlotSchema.safeParse(base).success).toBe(true));
  it("accepts 1h and 4h, rejects 5h", () => {
    expect(bookingSlotSchema.safeParse({ ...base, end: "2030-01-02T11:00:00+08:00" }).success).toBe(true);
    expect(bookingSlotSchema.safeParse({ ...base, end: "2030-01-02T14:00:00+08:00" }).success).toBe(true);
    expect(bookingSlotSchema.safeParse({ ...base, end: "2030-01-02T15:00:00+08:00" }).success).toBe(false);
  });
  it("rejects end <= start and part-hour times", () => {
    expect(bookingSlotSchema.safeParse({ ...base, end: base.start }).success).toBe(false);
    expect(bookingSlotSchema.safeParse({ ...base, end: "2030-01-02T09:00:00+08:00" }).success).toBe(false);
    expect(bookingSlotSchema.safeParse({ ...base, start: "2030-01-02T10:30:00+08:00" }).success).toBe(false);
  });
  it("rejects a bad court id and non-date strings", () => {
    expect(bookingSlotSchema.safeParse({ ...base, courtId: "x" }).success).toBe(false);
    expect(bookingSlotSchema.safeParse({ ...base, start: "tomorrow" }).success).toBe(false);
  });
});

describe("openPlayJoinSchema", () => {
  it.each(["1", "2", "3", "4", 4])("accepts %s slots", (slots) =>
    expect(openPlayJoinSchema.safeParse({ openPlayId: uuid, slots }).success).toBe(true));
  it.each(["0", "5", "-1", "1.5", "abc", ""])("rejects %s slots", (slots) =>
    expect(openPlayJoinSchema.safeParse({ openPlayId: uuid, slots }).success).toBe(false));
  it("coerces form strings to numbers", () =>
    expect(openPlayJoinSchema.parse({ openPlayId: uuid, slots: "3" }).slots).toBe(3));
});

describe("contactSchema", () => {
  const ok = { name: "Ana", email: "ana@example.com", message: "Do you rent paddles?" };
  it("accepts a valid message", () => expect(contactSchema.safeParse(ok).success).toBe(true));
  it.each([
    { ...ok, name: " " },
    { ...ok, email: "x" },
    { ...ok, message: "hi" },
    { ...ok, message: "x".repeat(2001) },
  ])("rejects %j", (bad) => expect(contactSchema.safeParse(bad).success).toBe(false));
});

describe("idSchema", () => {
  it("requires a uuid", () => {
    expect(idSchema.safeParse({ id: uuid }).success).toBe(true);
    expect(idSchema.safeParse({ id: "1" }).success).toBe(false);
  });
});
