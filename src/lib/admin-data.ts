import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AdminBlock,
  AdminBooking,
  AdminCourtPhoto,
  AdminPlayer,
  ContactMessage,
  Court,
  CourtHours,
  OpenPlay,
  Venue,
} from "@/lib/types";

// Admin reads. RLS only returns rows to an admin session; pages also call requireAdmin().
type Db = SupabaseClient;

const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
const head = { count: "exact", head: true } as const;

export async function getOverviewStats(db: Db, nowIso: string) {
  const [pending, upcoming, openPlays, unread, players] = await Promise.all([
    count(db.from("bookings").select("id", head).eq("status", "pending")),
    count(db.from("bookings").select("id", head).eq("status", "approved").gt("end_time", nowIso)),
    count(db.from("open_plays").select("id", head).eq("status", "open").gt("end_time", nowIso)),
    count(db.from("contact_messages").select("id", head).eq("status", "new")),
    count(db.from("profiles").select("id", head).eq("role", "player")),
  ]);
  return { pending, upcoming, openPlays, unread, players };
}

const BOOKING_COLS =
  "id, court_id, start_time, end_time, status, total_amount, admin_note, courts(name), profiles(full_name, email)";

export async function listAdminBookings(db: Db) {
  const [pending, history] = await Promise.all([
    db.from("bookings").select(BOOKING_COLS).eq("status", "pending").order("start_time"),
    db.from("bookings").select(BOOKING_COLS).neq("status", "pending").order("start_time", { ascending: false }).limit(50),
  ]);
  return {
    pending: (pending.data ?? []) as unknown as AdminBooking[],
    history: (history.data ?? []) as unknown as AdminBooking[],
  };
}

export async function listVenuesWithCourts(db: Db) {
  const [venues, courts] = await Promise.all([
    db.from("venues").select("id, name, address, description").order("name"),
    db.from("courts").select("*").order("name"),
  ]);
  const all = (courts.data ?? []) as Court[];
  return ((venues.data ?? []) as Venue[]).map((v) => ({ ...v, courts: all.filter((c) => c.venue_id === v.id) }));
}

export async function listCourtOptions(db: Db) {
  const { data } = await db.from("courts").select("id, name").order("name");
  return (data ?? []) as { id: string; name: string }[];
}

export async function getVenueAdmin(db: Db, id: string) {
  const { data } = await db.from("venues").select("id, name, address, description").eq("id", id).maybeSingle();
  return data as Venue | null;
}

export async function getCourtAdmin(db: Db, id: string) {
  const [court, hours, photos] = await Promise.all([
    db.from("courts").select("*, venues(name)").eq("id", id).maybeSingle(),
    db.from("court_hours").select("weekday, open_time, close_time, is_closed").eq("court_id", id).order("weekday"),
    db.from("court_photos").select("id, url, alt, sort_order").eq("court_id", id).order("sort_order"),
  ]);
  if (!court.data) return null;
  return {
    court: court.data as Court & { venues: { name: string } | null },
    hours: (hours.data ?? []) as CourtHours[],
    photos: (photos.data ?? []) as AdminCourtPhoto[],
  };
}

export async function listAdminOpenPlays(db: Db, sinceIso: string) {
  const { data } = await db
    .from("open_plays")
    .select("*, courts(name)")
    .gt("end_time", sinceIso)
    .order("start_time");
  return (data ?? []) as OpenPlay[];
}

export async function getAdminOpenPlay(db: Db, id: string) {
  const { data } = await db.from("open_plays").select("*, courts(name)").eq("id", id).maybeSingle();
  return data as OpenPlay | null;
}

export async function listBlocks(db: Db, sinceIso: string) {
  const { data } = await db
    .from("court_blocks")
    .select("id, court_id, start_time, end_time, reason, courts(name)")
    .gt("end_time", sinceIso)
    .order("start_time");
  return (data ?? []) as unknown as AdminBlock[];
}

// PostgREST treats , ( ) * as syntax inside or(...); strip them from the search term.
const searchTerm = (q: string) => q.trim().replace(/[,()*%\\]/g, " ").slice(0, 100);

export async function listPlayers(db: Db, q: string) {
  let query = db.from("profiles").select("id, full_name, email, role, created_at").order("created_at", { ascending: false }).limit(100);
  const term = searchTerm(q);
  if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
  const { data } = await query;
  return (data ?? []) as AdminPlayer[];
}

export async function listMessages(db: Db) {
  const { data } = await db
    .from("contact_messages")
    .select("id, name, email, message, status, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []) as ContactMessage[];
}
