import { formatManila, manilaTime } from "@/lib/time";
import type { ReceiptRow } from "@/lib/types";

/** Title, schedule line and status for either kind of receipt. */
export function describeReceipt(r: ReceiptRow) {
  if (r.bookings) {
    const b = r.bookings;
    return {
      title: `Court booking · ${b.courts?.name ?? "Court"}`,
      when: `${formatManila(new Date(b.start_time))} – ${manilaTime(new Date(b.end_time))}`,
      status: b.status,
    };
  }
  const e = r.open_play_entries;
  const play = e?.open_plays;
  return {
    title: `Open Play · ${play?.title ?? "Session"}`,
    when: play ? `${formatManila(new Date(play.start_time))} – ${manilaTime(new Date(play.end_time))}` : "",
    status: e?.status ?? "joined",
    detail: e ? `${e.slots_reserved} slot${e.slots_reserved > 1 ? "s" : ""}` : "",
  };
}
