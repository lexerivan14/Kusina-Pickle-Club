import { z } from "zod";
import { toManilaDate } from "@/lib/time";

export const COURT_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const COURT_PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const NOTE_MAX = 500;

const timeText = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 06:00.");
const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date.");
const localDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/, "Pick a valid date and time.");
const money = (label: string) =>
  z.coerce.number(`Enter ${label}.`).min(0, `${label} cannot be negative.`).max(1_000_000, `${label} is too large.`);

export const optionalText = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters.`).default("");

export const venueSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Enter a venue name.").max(100),
  address: optionalText(200),
  description: optionalText(1000),
});

export const courtSchema = z.object({
  id: z.uuid().optional(),
  venueId: z.uuid("Choose a venue."),
  name: z.string().trim().min(1, "Enter a court name.").max(100),
  surfaceType: z.string().trim().min(1, "Enter the surface.").max(100),
  hourlyRate: money("the hourly rate"),
  status: z.enum(["active", "maintenance"]),
  description: optionalText(1000),
});

export const courtHoursSchema = z
  .array(
    z.object({
      weekday: z.number().int().min(0).max(6),
      openTime: timeText,
      closeTime: timeText,
      isClosed: z.boolean(),
    }),
  )
  .length(7, "Set hours for all 7 days.")
  .superRefine((days, ctx) => {
    if (new Set(days.map((d) => d.weekday)).size !== 7) {
      ctx.addIssue({ code: "custom", message: "Each weekday must appear once." });
    }
    for (const d of days) {
      if (!d.isClosed && d.closeTime <= d.openTime) {
        ctx.addIssue({ code: "custom", message: "Closing time must be after opening time." });
      }
    }
  });

export const courtPhotoOrderSchema = z.object({
  courtId: z.uuid(),
  photoIds: z
    .array(z.uuid())
    .min(1, "Nothing to reorder.")
    .refine((ids) => new Set(ids).size === ids.length, "Each photo can appear once."),
});

export const courtPhotoFileSchema = z.object({
  type: z.enum(COURT_PHOTO_TYPES, "Use a PNG, JPEG or WebP image."),
  size: z.number().min(1, "Choose an image.").max(COURT_PHOTO_MAX_BYTES, "Image must be 5 MB or smaller."),
});

export const bookingDecisionSchema = z
  .object({
    bookingId: z.uuid(),
    decision: z.enum(["approve", "reject"]),
    note: z.string().trim().max(NOTE_MAX, `Keep the note under ${NOTE_MAX} characters.`),
  })
  .refine((v) => v.decision === "approve" || v.note.length > 0, {
    path: ["note"],
    message: "Add a note with the reason for rejecting.",
  });

export const openPlaySchema = z
  .object({
    id: z.uuid().optional(),
    courtId: z.uuid("Choose a court."),
    title: z.string().trim().min(1, "Enter a title.").max(100),
    date: dateText,
    startTime: timeText,
    endTime: timeText,
    maxPlayers: z.coerce.number("Enter the capacity.").int("Capacity must be a whole number.").min(1, "Capacity must be at least 1.").max(100),
    fee: money("the fee"),
  })
  .refine((v) => v.endTime > v.startTime, { path: ["endTime"], message: "End time must be after the start time." })
  .transform((v) => ({
    ...v,
    start: toManilaDate(v.date, v.startTime).toISOString(),
    end: toManilaDate(v.date, v.endTime).toISOString(),
  }));

export const courtBlockSchema = z
  .object({
    courtId: z.uuid("Choose a court."),
    start: localDateTime,
    end: localDateTime,
    reason: optionalText(200),
  })
  .refine((v) => v.end > v.start, { path: ["end"], message: "End must be after the start." })
  .transform((v) => ({
    ...v,
    start: toManilaDate(v.start.slice(0, 10), v.start.slice(11)).toISOString(),
    end: toManilaDate(v.end.slice(0, 10), v.end.slice(11)).toISOString(),
  }));
