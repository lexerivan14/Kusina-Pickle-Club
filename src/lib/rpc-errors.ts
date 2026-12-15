// Maps the exception codes raised by the SECURITY DEFINER RPCs to player-facing text.
// Anything unknown is hidden so database details never reach the browser.
const MESSAGES: Record<string, string> = {
  slot_unavailable: "That time was just taken. Pick another slot.",
  outside_hours: "That time is outside the court's opening hours.",
  in_the_past: "That time is in the past.",
  invalid_duration: "Book 1 to 4 whole hours.",
  court_unavailable: "This court is not available for booking.",
  not_cancellable: "This can no longer be cancelled.",
  invalid_slots: "Reserve 1 to 4 slots.",
  not_open: "This Open Play is no longer open for sign-ups.",
  not_enough_spots: "Not enough spots left for that many slots.",
  already_joined: "You already joined this Open Play.",
  invalid_message: "Check your message and try again.",
  not_pending: "This booking was already decided.",
  note_required: "Add a note with the reason for rejecting.",
  block_conflict: "That window overlaps a booking, Open Play or another block.",
  invalid_range: "End must be after the start.",
  invalid_capacity: "Capacity must be at least 1.",
  invalid_fee: "The fee cannot be negative.",
  invalid_title: "Enter a title.",
  capacity_below_joined: "Capacity cannot be lower than the slots already reserved.",
  court_in_use: "This court has upcoming bookings or Open Play, or booking history. Cancel those first or set it to maintenance.",
  invalid_photos: "The photo list is out of date. Reload and try again.",
  not_found: "That record no longer exists.",
  "not allowed": "You can't do that.",
};

export const GENERIC_ERROR = "Something went wrong. Please try again.";

export function rpcErrorMessage(message: string | undefined): string {
  const code = Object.keys(MESSAGES).find((k) => message?.includes(k));
  return code ? MESSAGES[code] : GENERIC_ERROR;
}
