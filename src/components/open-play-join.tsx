"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatPeso } from "@/lib/time";
import { inputClass } from "@/components/ui";

// Join fields for an Open Play session: a capacity meter where the slots you are
// about to reserve show in amber next to the taken ones, the Slots select, and the
// subtotal, all updating together.
export function OpenPlayJoin({ maxSlots, fee, taken, max }: { maxSlots: number; fee: number; taken: number; max: number }) {
  const [slots, setSlots] = useState(1);
  const shown = Math.min(max, 32);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <div
          className="flex gap-1"
          role="meter"
          aria-label="Spots taken"
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={taken}
        >
          {Array.from({ length: shown }, (_, i) => (
            <span
              key={i}
              className={cn(
                "h-3 flex-1 rounded-full transition-colors duration-150",
                i < taken ? "bg-primary" : i < taken + slots ? "bg-ball ring-1 ring-ball-ink/40" : "bg-surface ring-1 ring-border",
              )}
            />
          ))}
        </div>
        <p className="mt-2 flex justify-between text-[13px] text-muted-foreground">
          <span className="tabular-nums">
            {taken} of {max} taken
          </span>
          <span className="tabular-nums text-ball-ink">+{slots} yours</span>
        </p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="flex w-32 flex-col gap-1.5 text-sm font-medium">
          Slots
          <select name="slots" value={slots} onChange={(e) => setSlots(Number(e.target.value))} className={inputClass}>
            {Array.from({ length: maxSlots }, (_, n) => n + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <p className="text-right">
          <span className="block text-[13px] text-muted-foreground">
            <span className="tabular-nums">{slots}</span> × <span className="tabular-nums">{formatPeso(fee)}</span>
          </span>
          <span key={slots} className="inline-block animate-rise font-serif text-3xl tabular-nums">
            {formatPeso(fee * slots)}
          </span>
        </p>
      </div>
    </div>
  );
}
