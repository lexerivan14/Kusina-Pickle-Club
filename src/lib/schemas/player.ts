import { z } from "zod";

export const MAX_BOOKING_HOURS = 4;
export const MAX_OPEN_PLAY_SLOTS = 4;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

export const idSchema = z.object({ id: z.uuid() });

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(100),
});

// Validates File metadata (type + size) before the upload reaches Storage.
export const avatarFileSchema = z.object({
  type: z.enum(AVATAR_TYPES, "Use a PNG, JPEG or WebP image."),
  size: z
    .number()
    .min(1, "Choose an image.")
    .max(AVATAR_MAX_BYTES, "Image must be 2 MB or smaller."),
});

const hourMs = 3_600_000;

export const bookingSlotSchema = z
  .object({
    courtId: z.uuid(),
    start: z.iso.datetime({ offset: true, message: "Pick a valid start time." }),
    end: z.iso.datetime({ offset: true, message: "Pick a valid end time." }),
  })
  .superRefine((v, ctx) => {
    const s = Date.parse(v.start);
    const e = Date.parse(v.end);
    const hours = (e - s) / hourMs;
    if (s % hourMs !== 0 || e % hourMs !== 0) {
      ctx.addIssue({ code: "custom", message: "Bookings start and end on the hour." });
    } else if (hours < 1 || hours > MAX_BOOKING_HOURS) {
      ctx.addIssue({ code: "custom", message: `Book 1 to ${MAX_BOOKING_HOURS} hours.` });
    }
  });

export const openPlayJoinSchema = z.object({
  openPlayId: z.uuid(),
  slots: z.coerce
    .number()
    .int("Choose a whole number of slots.")
    .min(1, "Reserve at least 1 slot.")
    .max(MAX_OPEN_PLAY_SLOTS, `Reserve at most ${MAX_OPEN_PLAY_SLOTS} slots.`),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100),
  email: z.email("Enter a valid email."),
  message: z.string().trim().min(10, "Write at least 10 characters.").max(2000),
});
