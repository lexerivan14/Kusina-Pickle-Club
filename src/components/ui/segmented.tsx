"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ---------- Segmented control: a sliding pill under the chosen option ---------- */

type Option<T extends string | number> = { value: T; label: ReactNode; text?: string };

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  const index = Math.max(
    options.findIndex((o) => o.value === value),
    0,
  );

  // Arrow keys move the choice, as in a native radio group.
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = options[(index + step + options.length) % options.length];
    onChange(next.value);
    const group = e.currentTarget;
    requestAnimationFrame(() => group.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus());
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn("relative grid rounded-full border border-border bg-surface p-1", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(max-content, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-full border border-border bg-card shadow-[0_1px_2px_rgb(24_24_27/0.08)] transition-transform duration-200 ease-out"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => {
        const checked = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={o.text}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative z-10 h-9 rounded-full px-3 text-sm font-medium whitespace-nowrap transition-colors duration-150",
              "focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
              checked ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Status tabs: filter server-rendered rows by their data-status ---------- */

const TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
] as const;

type Filter = (typeof TABS)[number]["value"];

// The rows stay server-rendered; the chosen tab sets data-filter on their wrapper
// and globals.css hides rows whose data-status differs, so switching is instant.
export function StatusTabs({ counts, children }: { counts: Partial<Record<Filter, number>>; children: ReactNode }) {
  const [filter, setFilter] = useState<Filter>("all");
  const empty = filter !== "all" && !counts[filter];
  return (
    <div>
      <div className="-mx-6 mb-6 overflow-x-auto px-6 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <Segmented
          label="Filter by status"
          value={filter}
          onChange={setFilter}
          className="w-max"
          options={TABS.map((t) => ({
            value: t.value,
            text: `${t.label} (${counts[t.value] ?? 0})`,
            label: (
              <>
                {t.label} <span className="ml-1 text-muted-foreground tabular-nums">{counts[t.value] ?? 0}</span>
              </>
            ),
          }))}
        />
      </div>
      <div data-filter={filter}>{children}</div>
      {empty && (
        <p className="rounded-lg border border-dashed border-border-strong/70 bg-card px-6 py-8 text-center text-[15px] text-muted-foreground">
          No {filter} bookings.
        </p>
      )}
    </div>
  );
}
