"use client";

import { useActionState, useMemo, useState } from "react";
import { bookCourt } from "@/actions/bookings";
import { buttonClass, FormMessage, inputClass } from "@/components/ui";
import { formatManila, formatPeso, manilaTime } from "@/lib/time";
import type { ActionState } from "@/lib/actions";

export type GridSlot = {
  start: string;
  end: string;
  status: "free" | "busy" | "past";
  note?: string;
};

const MAX_HOURS = 4;

// Daily grid: free hours are selectable, busy ones show what holds them.
export function BusyGrid({
  courtId,
  slots,
  hourlyRate,
  canBook,
}: {
  courtId: string;
  slots: GridSlot[];
  hourlyRate: number;
  canBook: boolean;
}) {
  const [startIdx, setStartIdx] = useState<number | null>(null);
  const [hours, setHours] = useState(1);
  const [state, action, pending] = useActionState<ActionState, FormData>(bookCourt, {});

  // How many consecutive free hours follow the chosen start (capped at 4).
  const maxHours = useMemo(() => {
    if (startIdx === null) return 1;
    let n = 0;
    while (n < MAX_HOURS && slots[startIdx + n]?.status === "free") n++;
    return n;
  }, [slots, startIdx]);

  const span = Math.min(hours, maxHours);
  const picked = startIdx === null ? null : { start: slots[startIdx].start, end: slots[startIdx + span - 1].end };

  return (
    <div className="flex flex-col gap-4">
      <div data-testid="busy-grid" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {slots.map((s, i) => {
          const selected = startIdx !== null && i >= startIdx && i < startIdx + span;
          const free = s.status === "free" && canBook;
          return (
            <button
              key={s.start}
              type="button"
              data-slot-status={s.status}
              disabled={!free}
              aria-pressed={selected}
              onClick={() => setStartIdx(i)}
              className={`rounded-md border px-2 py-2 text-left text-xs ${
                selected
                  ? "border-green-700 bg-green-100 text-green-900"
                  : s.status === "free"
                    ? "border-zinc-300 hover:border-zinc-500 dark:border-zinc-700"
                    : "border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
              }`}
            >
              <span className="block font-medium">{manilaTime(new Date(s.start))}</span>
              <span className="block truncate">
                {s.status === "free" ? "Open" : s.status === "past" ? "Past" : (s.note ?? "Busy")}
              </span>
            </button>
          );
        })}
      </div>

      {!canBook ? null : picked ? (
        <form action={action} className="flex flex-wrap items-end gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
          <input type="hidden" name="courtId" value={courtId} />
          <input type="hidden" name="start" value={picked.start} />
          <input type="hidden" name="end" value={picked.end} />
          <label className="flex flex-col gap-1 text-sm">
            Hours
            <select
              className={inputClass}
              value={span}
              onChange={(e) => setHours(Number(e.target.value))}
            >
              {Array.from({ length: maxHours }, (_, n) => n + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <p className="text-sm">
            {formatManila(new Date(picked.start), { weekday: "short", hour: "numeric", minute: "2-digit" })} –{" "}
            {manilaTime(new Date(picked.end))} · {formatPeso(hourlyRate * span)}
          </p>
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? "Booking…" : "Confirm booking"}
          </button>
          <FormMessage error={state.error} />
        </form>
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Pick an open hour to book.</p>
      )}
    </div>
  );
}
