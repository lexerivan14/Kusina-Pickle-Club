// Row shapes for the queries in data.ts (hand-written until `supabase gen types` is wired in).
export type Venue = { id: string; name: string; address: string; description: string };

export type Court = {
  id: string;
  venue_id: string;
  name: string;
  surface_type: string;
  hourly_rate: number | string;
  status: "active" | "maintenance";
  image_url: string | null;
  description: string;
  open_time: string;
  close_time: string;
};

export type CourtHours = { weekday: number; open_time: string; close_time: string; is_closed: boolean };
export type CourtPhoto = { id: string; url: string; alt: string };
export type BusyRow = { kind: "booking" | "open_play" | "block"; label: string; start_time: string; end_time: string };

export type OpenPlay = {
  id: string;
  court_id: string;
  title: string;
  start_time: string;
  end_time: string;
  max_players: number;
  fee: number | string;
  status: "open" | "closed" | "cancelled";
  image_url?: string | null;
  courts: { name: string; image_url?: string | null } | null;
};

export type RosterRow = { display_name: string; slots_reserved: number };
export type BookingStatus = "pending" | "approved" | "rejected" | "cancelled";

export type BookingRow = {
  id: string;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  total_amount: number | string;
  courts: { name: string } | null;
};

export type EntryRow = {
  id: string;
  slots_reserved: number;
  status: "joined" | "cancelled";
  open_plays: { id: string; title: string; start_time: string; end_time: string; courts: { name: string } | null } | null;
};

export type ReceiptRow = {
  id: string;
  reference_code: string;
  amount: number | string;
  issued_at: string;
  bookings: BookingRow | null;
  open_play_entries: EntryRow | null;
};

export type AdminBooking = BookingRow & {
  court_id: string;
  admin_note: string | null;
  profiles: { full_name: string; email: string } | null;
};

export type AdminBlock = {
  id: string;
  court_id: string;
  start_time: string;
  end_time: string;
  reason: string | null;
  courts: { name: string } | null;
};
export type AdminPlayer = { id: string; full_name: string; email: string; role: "player" | "admin"; created_at: string };
export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  status: "new" | "read";
  created_at: string;
};
export type AdminCourtPhoto = CourtPhoto & { sort_order: number };
