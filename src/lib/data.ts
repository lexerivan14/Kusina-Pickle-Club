import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  BookingRow,
  BusyRow,
  Court,
  CourtHours,
  CourtPhoto,
  EntryRow,
  OpenPlay,
  ReceiptRow,
  RosterRow,
  Venue,
} from "@/lib/types";

// Thin typed wrappers over PostgREST/RPC reads. RLS decides what each caller sees.
type Db = SupabaseClient;

const BOOKING_COLS = "id, start_time, end_time, status, total_amount, courts(name)";
const ENTRY_COLS =
  "id, slots_reserved, status, open_plays(id, title, start_time, end_time, courts(name))";

export async function listVenues(db: Db) {
  const { data } = await db.from("venues").select("id, name, address, description").order("name");
  return (data ?? []) as Venue[];
}

export async function getVenue(db: Db, id: string) {
  const { data } = await db.from("venues").select("id, name, address, description").eq("id", id).maybeSingle();
  return data as Venue | null;
}

export async function listCourts(db: Db, venueId: string) {
  const { data } = await db.from("courts").select("*").eq("venue_id", venueId).order("name");
  return (data ?? []) as Court[];
}

export async function getCourt(db: Db, id: string) {
  const { data } = await db.from("courts").select("*, venues(name)").eq("id", id).maybeSingle();
  return data as (Court & { venues: { name: string } | null }) | null;
}

export async function getCourtDetails(db: Db, courtId: string) {
  const [hours, photos] = await Promise.all([
    db.from("court_hours").select("weekday, open_time, close_time, is_closed").eq("court_id", courtId).order("weekday"),
    db.from("court_photos").select("id, url, alt").eq("court_id", courtId).order("sort_order"),
  ]);
  return {
    hours: (hours.data ?? []) as CourtHours[],
    photos: (photos.data ?? []) as CourtPhoto[],
  };
}

export async function getCourtBusy(db: Db, courtId: string, day: string) {
  const { data } = await db.rpc("court_busy", { p_court_id: courtId, p_day: day });
  return (data ?? []) as BusyRow[];
}

export async function listOpenPlays(db: Db, nowIso: string) {
  const [plays, taken] = await Promise.all([
    db
      .from("open_plays")
      .select("*, courts(name, image_url)")
      .neq("status", "cancelled")
      .gt("end_time", nowIso)
      .order("start_time"),
    db.rpc("open_play_taken"),
  ]);
  const takenBy = new Map<string, number>(
    ((taken.data ?? []) as { open_play_id: string; taken: number }[]).map((t) => [t.open_play_id, t.taken]),
  );
  return ((plays.data ?? []) as OpenPlay[]).map((p) => ({ ...p, taken: takenBy.get(p.id) ?? 0 }));
}

export async function getOpenPlay(db: Db, id: string) {
  const [play, roster] = await Promise.all([
    db.from("open_plays").select("*, courts(name, image_url)").eq("id", id).maybeSingle(),
    db.rpc("open_play_roster", { p_open_play_id: id }),
  ]);
  if (!play.data) return null;
  const rows = (roster.data ?? []) as RosterRow[];
  return {
    play: play.data as OpenPlay,
    roster: rows,
    taken: rows.reduce((n, r) => n + r.slots_reserved, 0),
  };
}

export async function getMyEntry(db: Db, userId: string, openPlayId: string) {
  const { data } = await db
    .from("open_play_entries")
    .select("id, slots_reserved")
    .eq("user_id", userId)
    .eq("open_play_id", openPlayId)
    .eq("status", "joined")
    .maybeSingle();
  return data as { id: string; slots_reserved: number } | null;
}

export async function listMyBookings(db: Db, userId: string) {
  const { data } = await db
    .from("bookings")
    .select(BOOKING_COLS)
    .eq("user_id", userId)
    .order("start_time", { ascending: false });
  return (data ?? []) as unknown as BookingRow[];
}

export async function listMyEntries(db: Db, userId: string) {
  const { data } = await db
    .from("open_play_entries")
    .select(ENTRY_COLS)
    .eq("user_id", userId)
    .eq("status", "joined")
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as EntryRow[];
}

const RECEIPT_COLS = `id, reference_code, amount, issued_at, bookings(${BOOKING_COLS}), open_play_entries(${ENTRY_COLS})`;

export async function listMyReceipts(db: Db, userId: string) {
  const { data } = await db
    .from("receipts")
    .select(RECEIPT_COLS)
    .eq("user_id", userId)
    .order("issued_at", { ascending: false });
  return (data ?? []) as unknown as ReceiptRow[];
}

export async function getMyReceipt(db: Db, userId: string, id: string) {
  const { data } = await db.from("receipts").select(RECEIPT_COLS).eq("user_id", userId).eq("id", id).maybeSingle();
  return data as unknown as ReceiptRow | null;
}

export async function getMyProfile(db: Db, userId: string) {
  const { data } = await db.from("profiles").select("full_name, email, avatar_url").eq("id", userId).single();
  return data as { full_name: string; email: string; avatar_url: string | null } | null;
}
