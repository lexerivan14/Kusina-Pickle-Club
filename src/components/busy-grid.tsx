"use client";

import { useActionState, useRef, useState, type KeyboardEvent } from "react";
import { Loader2 } from "lucide-react";
import { bookCourt } from "@/actions/bookings";
import { buttonVariants, FormMessage } from "@/components/ui";
import { cn } from "@/lib/utils";
import { formatManila, formatPeso, manilaTime } from "@/lib/time";
import type { ActionState } from "@/lib/actions";

export type GridSlot = {
  start: string;
  end: string;
  status: "free" | "busy" | "past";
  kind?: "booking" | "open_play" | "block";
  note?: string;
};

const MAX_HOURS = 4;

type Look = "free" | "preview" | "selected" | "booked" | "openplay" | "blocked" | "past";

const LOOKS: Record<Look, string> = {
  free: "border-border bg-card text-foreground hover:border-border-strong",
  preview: "border-dashed border-ball-ink/50 bg-ball/60 text-ball-ink",
  selected: "border-ball-ink/60 bg-ball text-ball-ink",
  booked: "border-border bg-surface text-muted-foreground",
  openplay: "border-primary-tint-line bg-primary-tint text-primary",
  blocked: "border-[#fecaca] bg-destructive-tint text-destructive",
  past: "border-transparent bg-surface/60 text-muted-foreground/70",
};

const LEGEND: { look: Look; label: string }[] = [
  { look: "free", label: "Available" },
  { look: "selected", label: "Selected" },
  { look: "booked", label: "Booked" },
  { look: "openplay", label: "Open Play" },
  { look: "blocked", label: "Blocked" },
];

const stripes = { backgroundImage: "repeating-linear-gradient(135deg, rgb(24 24 27 / 0.05) 0 6px, transparent 6px 12px)" };

// Daily grid. Click an open hour to select it; hover (or arrow to) another open hour
// to preview the range and its price, click it to stretch the booking up to 4 hours.
// Escape clears. The sticky bar keeps the range and live total in view.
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
  const [anchor, setAnchor] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [state, action, pending] = useActionState<ActionState, FormData>(bookCourt, {});
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const isFree = (i: number) => slots[i]?.status === "free";

  // A range is bookable when every hour in it is open and it is at most 4 hours.
  function span(a: number, b: number): [number, number] | null {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (hi - lo + 1 > MAX_HOURS) return null;
    for (let i = lo; i <= hi; i++) if (!isFree(i)) return null;
    return [lo, hi];
  }

  const selected = anchor !== null && end !== null ? span(anchor, end) : null;
  const preview = canBook && anchor !== null && hover !== null && hover !== end ? span(anchor, hover) : null;
  const shown = preview ?? selected;
  const hours = shown ? shown[1] - shown[0] + 1 : 0;
  const within = (r: [number, number] | null, i: number) => r !== null && i >= r[0] && i <= r[1];

  function clear() {
    setAnchor(null);
    setEnd(null);
    setHover(null);
  }

  function choose(i: number) {
    if (!canBook || !isFree(i)) return;
    if (anchor === null) {
      setAnchor(i);
      setEnd(i);
    } else if (i === anchor && end === anchor) {
      clear();
    } else if (span(anchor, i)) {
      setEnd(i);
    } else {
      setAnchor(i);
      setEnd(i);
    }
  }

  // Arrow keys move between open hours; up and down jump a row.
  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (e.key === "Escape") {
      clear();
      return;
    }
    const buttons = refs.current;
    const top = buttons[0]?.offsetTop ?? 0;
    const cols = Math.max(buttons.filter((b) => b && b.offsetTop === top).length, 1);
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (!step) return;
    e.preventDefault();
    for (let j = i + step; j >= 0 && j < slots.length; j += step) {
      if (buttons[j] && !buttons[j]!.disabled) {
        buttons[j]!.focus();
        return;
      }
    }
  }

  const focusable = end ?? slots.findIndex((s) => s.status === "free");

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-muted-foreground" aria-label="Legend">
        {LEGEND.map((l) => (
          <li key={l.look} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn("size-3 rounded-[4px] border", LOOKS[l.look])}
              style={l.look === "booked" ? stripes : undefined}
            />
            {l.label}
          </li>
        ))}
      </ul>

      <div
        data-testid="busy-grid"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6"
        onMouseLeave={() => setHover(null)}
      >
        {slots.map((s, i) => {
          const look: Look =
            s.status === "past"
              ? "past"
              : s.status === "busy"
                ? s.kind === "open_play"
                  ? "openplay"
                  : s.kind === "block"
                    ? "blocked"
                    : "booked"
                : within(selected, i)
                  ? "selected"
                  : within(preview, i)
                    ? "preview"
                    : "free";
          const label =
            look === "selected"
              ? "Selected"
              : look === "free" || look === "preview"
                ? "Open"
                : look === "past"
                  ? "Past"
                  : look === "booked"
                    ? "Booked"
                    : (s.note ?? (look === "openplay" ? "Open Play" : "Blocked"));
          const open = s.status === "free" && canBook;
          return (
            <button
              key={s.start}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              data-slot-status={s.status}
              data-slot-kind={s.kind}
              disabled={!open}
              aria-pressed={look === "selected"}
              aria-label={`${manilaTime(new Date(s.start))} to ${manilaTime(new Date(s.end))}, ${label}`}
              tabIndex={i === focusable ? 0 : -1}
              onClick={() => choose(i)}
              onMouseEnter={() => open && setHover(i)}
              onFocus={() => setHover(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              style={look === "booked" ? stripes : undefined}
              className={cn(
                "min-h-14 rounded-md border px-3 py-2 text-left text-sm transition-[background-color,border-color,color,transform] duration-150",
                "focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none",
                open && "active:scale-[0.98]",
                LOOKS[look],
              )}
            >
              <span className="block font-medium tabular-nums">{manilaTime(new Date(s.start))}</span>
              <span className="block truncate text-xs opacity-80">{label}</span>
            </button>
          );
        })}
      </div>

      {canBook && (
        <form
          action={action}
          className="sticky bottom-4 z-20 rounded-2xl border border-border bg-card/95 p-4 shadow-[0_12px_32px_-16px_rgb(24_24_27/0.35)] backdrop-blur-md"
        >
          <input type="hidden" name="courtId" value={courtId} />
          {selected && (
            <>
              <input type="hidden" name="start" value={slots[selected[0]].start} />
              <input type="hidden" name="end" value={slots[selected[1]].end} />
            </>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div aria-live="polite" className="min-w-0">
              {shown ? (
                <>
                  <p className="text-[13px] text-muted-foreground">
                    {preview ? "Preview" : "Your booking"} · <span className="tabular-nums">{hours}</span> hour{hours > 1 ? "s" : ""} ×{" "}
                    <span className="tabular-nums">{formatPeso(hourlyRate)}</span>
                  </p>
                  <p className="font-medium tabular-nums">
                    {formatManila(new Date(slots[shown[0]].start), { weekday: "short", day: "numeric", month: "short" })} ·{" "}
                    {manilaTime(new Date(slots[shown[0]].start))} – {manilaTime(new Date(slots[shown[1]].end))}
                  </p>
                </>
              ) : (
                <p className="text-[15px] text-muted-foreground">Pick an open hour; pick another to stretch it up to 4 hours.</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {shown && (
                <p className="font-serif text-2xl tabular-nums" key={`${shown[0]}-${shown[1]}`}>
                  <span className="inline-block animate-rise">{formatPeso(hourlyRate * hours)}</span>
                </p>
              )}
              {selected && (
                <>
                  <button type="button" onClick={clear} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                    Clear
                  </button>
                  <button type="submit" disabled={pending} className={buttonVariants()}>
                    {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                    Confirm booking
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="mt-3 empty:hidden">
            <FormMessage error={state.error} />
          </div>
        </form>
      )}
    </div>
  );
}
