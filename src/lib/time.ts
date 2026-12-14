// Business time is Asia/Manila (UTC+8, no DST). Reservations are half-open
// ranges [start, end): a range ending at 11:00 does not clash with one starting at 11:00.

export const TZ = "Asia/Manila";
const MANILA_OFFSET = "+08:00";
const HOUR_MS = 3_600_000;

export type Range = { start: Date; end: Date };
export type SlotStatus = "free" | "busy" | "past";

export function overlaps(a: Range, b: Range): boolean {
  return a.start < b.end && b.start < a.end;
}

export function hoursBetween(r: Range): number {
  return (r.end.getTime() - r.start.getTime()) / HOUR_MS;
}

/** Calendar date (YYYY-MM-DD) of an instant in Manila. */
export function manilaDate(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

/** Wall-clock time (HH:MM, 24h) of an instant in Manila. */
export function manilaTime(d: Date): string {
  return d.toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
}

/** Instant for a Manila calendar date and HH:MM time. */
export function toManilaDate(date: string, time: string): Date {
  return new Date(`${date}T${time.slice(0, 5)}:00${MANILA_OFFSET}`);
}

/** Day of week of a calendar date, 0 = Sunday (matches Postgres extract(dow)). */
export function manilaWeekday(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** One-hour slots covering [open, close) on a Manila date. */
export function hourlySlots(date: string, open: string, close: string): Range[] {
  const start = toManilaDate(date, open).getTime();
  const end = toManilaDate(date, close).getTime();
  const slots: Range[] = [];
  for (let t = start; t + HOUR_MS <= end; t += HOUR_MS) {
    slots.push({ start: new Date(t), end: new Date(t + HOUR_MS) });
  }
  return slots;
}

/** True when the range sits on one Manila day, between open and close. */
export function isWithinOperatingHours(r: Range, open: string, close: string): boolean {
  const day = manilaDate(r.start);
  if (manilaDate(r.end) !== day) return false;
  return r.start >= toManilaDate(day, open) && r.end <= toManilaDate(day, close);
}

export function slotStatus(slot: Range, busy: Range[], now: Date = new Date()): SlotStatus {
  if (slot.start <= now) return "past";
  return busy.some((b) => overlaps(slot, b)) ? "busy" : "free";
}

export function formatManila(
  d: Date,
  opts: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" },
): string {
  return d.toLocaleString("en-PH", { timeZone: TZ, ...opts });
}

export function formatPeso(amount: number | string): string {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(Number(amount));
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
