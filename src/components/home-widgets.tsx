"use client";

import { useId, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

// Interactive parts of the home page. Plain React state, Tailwind for every style.

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 });

/* ---------- Segmented control: a sliding pill under the chosen option ---------- */

type Option<T extends string | number> = { value: T; label: string };

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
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
      className="relative grid rounded-full border border-hairline bg-inset p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-full border border-hairline bg-white shadow-[0_1px_2px_rgb(24_24_27/0.08)] transition-transform duration-200 ease-out"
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
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative z-10 h-9 rounded-full px-3 text-sm font-medium whitespace-nowrap transition-colors duration-150",
              checked ? "text-charcoal" : "text-ash hover:text-charcoal",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Court cost: rate × hours, split between players ---------- */

const SURFACES = [
  { value: "hard", label: "Hard court", rate: 400, courts: "Courts 1 and 2" },
  { value: "cushioned", label: "Cushioned", rate: 500, courts: "Courts 3 and 4" },
] as const;

export function CourtCost() {
  const [surface, setSurface] = useState<"hard" | "cushioned">("hard");
  const [hours, setHours] = useState(2);
  const [players, setPlayers] = useState(4);
  const s = SURFACES.find((x) => x.value === surface)!;
  const total = s.rate * hours;
  const each = Math.ceil(total / players);

  return (
    <div className="rounded-2xl border border-hairline bg-white p-5 shadow-[0_1px_2px_rgb(24_24_27/0.04)] sm:p-6">
      <div className="flex flex-col gap-4">
        <Segmented
          label="Surface"
          value={surface}
          onChange={setSurface}
          options={SURFACES.map((x) => ({ value: x.value, label: x.label }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-[13px] text-ash">Hours</span>
            <Segmented label="Hours" value={hours} onChange={setHours} options={[1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] text-ash">Split between</span>
            <Segmented
              label="Players splitting the cost"
              value={players}
              onChange={setPlayers}
              options={[1, 2, 4].map((n) => ({ value: n, label: n === 1 ? "Just me" : `${n} players` }))}
            />
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-end justify-between gap-4 border-t border-hairline pt-5">
        <div>
          <p className="text-[13px] text-ash" aria-live="polite">
            {s.courts} · <span className="tabular-nums" data-assumed>{peso.format(s.rate)}</span> an hour ×{" "}
            <span className="tabular-nums">{hours}</span>
          </p>
          <p className="mt-1 font-serif text-4xl tabular-nums text-charcoal">
            {/* key restarts the rise each time the figure changes */}
            <span key={`${surface}-${hours}-${players}`} className="inline-block animate-rise">
              {peso.format(players === 1 ? total : each)}
            </span>
            {players > 1 && <span className="ml-2 font-sans text-sm text-ash">each</span>}
          </p>
          {players > 1 && (
            <p className="text-[13px] text-ash">
              <span className="tabular-nums">{peso.format(total)}</span> for the court
            </p>
          )}
        </div>
        <Link
          href="/venues"
          className="group inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-court px-4 text-sm font-medium text-white transition-[background-color,transform] duration-150 hover:bg-court-hover active:scale-[0.98]"
        >
          Book a court
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

/* ---------- Live clock shared by every countdown on the page ---------- */

let now = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  cb();
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

const getNow = () => now;
const getServerNow = () => 0; // no clock on the server: the countdown fills in after hydration

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function Countdown({ startIso, endIso }: { startIso: string; endIso: string }) {
  const t = useSyncExternalStore(subscribe, getNow, getServerNow);
  if (!t) return <span className="tabular-nums text-ash">--d --h --m --s</span>;
  const start = Date.parse(startIso);
  if (t >= Date.parse(endIso)) return <span>Finished</span>;
  if (t >= start)
    return (
      <span className="inline-flex items-center gap-2 text-court">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-court opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-court" />
        </span>
        On court now
      </span>
    );
  const s = Math.floor((start - t) / 1000);
  const d = Math.floor(s / 86400);
  return (
    <span className="tabular-nums">
      {d > 0 && `${d}d `}
      {pad(Math.floor((s % 86400) / 3600))}h {pad(Math.floor((s % 3600) / 60))}m {pad(s % 60)}s
    </span>
  );
}

/* ---------- Spots meter: one segment per player place ---------- */

export function SpotsMeter({ taken, max }: { taken: number; max: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const left = Math.max(max - taken, 0);
  const shown = Math.min(max, 24);
  return (
    <div>
      <div
        className="flex gap-1"
        role="meter"
        aria-label="Spots taken"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={taken}
        onMouseLeave={() => setHover(null)}
      >
        {Array.from({ length: shown }, (_, i) => {
          const filled = i < taken;
          const preview = hover !== null && !filled && i <= hover && i < taken + 4;
          return (
            <span
              key={i}
              onMouseEnter={() => setHover(i)}
              className={cn(
                "h-2.5 flex-1 rounded-full transition-colors duration-150",
                filled ? "bg-court" : preview ? "bg-optic ring-1 ring-optic-ink/40" : "bg-inset ring-1 ring-hairline",
              )}
            />
          );
        })}
      </div>
      <p className="mt-2 flex justify-between text-[13px] text-ash">
        <span className="tabular-nums">
          {taken} of {max} spots taken
        </span>
        <span className="tabular-nums">
          {hover !== null && hover >= taken
            ? `${Math.min(hover - taken + 1, 4)} slot${Math.min(hover - taken + 1, 4) > 1 ? "s" : ""} for you`
            : left === 0
              ? "Full"
              : `${left} left`}
        </span>
      </p>
    </div>
  );
}

/* ---------- The kitchen: a top view of the court with its zones ---------- */

const ZONES = {
  kitchen: {
    label: "Kitchen",
    title: "The kitchen",
    text: "7 feet back from the net on both sides. You can stand in it; you can't volley from it.",
  },
  serve: {
    label: "Serve",
    title: "Service boxes",
    text: "Each box is 10 by 15 feet. Serve underhand, diagonally, past the far kitchen line.",
  },
  court: {
    label: "Whole court",
    title: "The court",
    text: "20 by 44 feet, the size of a doubles badminton court. A net 34 inches high at the centre.",
  },
} as const;

type Zone = keyof typeof ZONES;

export function KitchenCourt() {
  const [zone, setZone] = useState<Zone>("kitchen");
  const descId = useId();
  const z = ZONES[zone];
  const on = (k: Zone) => (zone === k ? 1 : 0);

  return (
    <div className="rounded-2xl border border-hairline bg-white p-5 shadow-[0_1px_2px_rgb(24_24_27/0.04)] sm:p-6">
      <Segmented
        label="Court zone"
        value={zone}
        onChange={setZone}
        options={(Object.keys(ZONES) as Zone[]).map((k) => ({ value: k, label: ZONES[k].label }))}
      />

      {/* 20 x 44 ft at 10 units a foot, with a 20-unit margin */}
      <svg viewBox="0 0 480 240" className="mt-5 w-full" role="img" aria-describedby={descId}>
        <title>Top view of a pickleball court</title>
        <rect x="0" y="0" width="480" height="240" rx="14" className="fill-court-hover" />
        <rect x="20" y="20" width="440" height="200" className="fill-court" />

        {/* Zone fills; hover a zone to pick it */}
        <g className="fill-optic transition-opacity duration-200" style={{ opacity: on("kitchen") }}>
          <rect x="170" y="20" width="140" height="200" />
        </g>
        <g className="fill-optic transition-opacity duration-200" style={{ opacity: on("serve") * 0.95 }}>
          <rect x="20" y="120" width="150" height="100" />
          <rect x="310" y="20" width="150" height="100" />
        </g>
        <rect
          x="20"
          y="20"
          width="440"
          height="200"
          fill="none"
          className="stroke-optic transition-opacity duration-200"
          strokeWidth="8"
          style={{ opacity: on("court") }}
        />
        <rect x="170" y="20" width="140" height="200" fill="transparent" onMouseEnter={() => setZone("kitchen")} />
        <rect x="20" y="20" width="150" height="200" fill="transparent" onMouseEnter={() => setZone("serve")} />
        <rect x="310" y="20" width="150" height="200" fill="transparent" onMouseEnter={() => setZone("serve")} />

        {/* Lines */}
        <g fill="none" stroke="white" strokeWidth="2.5" pointerEvents="none">
          <rect x="20" y="20" width="440" height="200" />
          <line x1="170" y1="20" x2="170" y2="220" />
          <line x1="310" y1="20" x2="310" y2="220" />
          <line x1="20" y1="120" x2="170" y2="120" />
          <line x1="310" y1="120" x2="460" y2="120" />
        </g>
        {/* Net */}
        <line x1="240" y1="8" x2="240" y2="232" className="stroke-charcoal" strokeWidth="4" pointerEvents="none" />
        <line x1="240" y1="8" x2="240" y2="232" stroke="white" strokeWidth="1.5" strokeDasharray="2 4" pointerEvents="none" />

        {/* The serve: an arc from the right box of one side into the diagonal box */}
        <g style={{ opacity: on("serve") }} className="transition-opacity duration-200" pointerEvents="none">
          <path
            d="M 60 170 Q 240 40 400 70"
            fill="none"
            className="animate-serve stroke-charcoal"
            strokeWidth="2.5"
            strokeDasharray="8 4"
            strokeLinecap="round"
          />
          <circle cx="60" cy="170" r="7" className="fill-optic stroke-optic-ink" strokeWidth="1.5" />
        </g>

        {/* Labels */}
        <g className="fill-optic-ink font-sans text-[13px] font-semibold" pointerEvents="none">
          <g style={{ opacity: on("kitchen") }} className="transition-opacity">
            <text x="205" y="125" textAnchor="middle">7 ft</text>
            <text x="275" y="125" textAnchor="middle">7 ft</text>
          </g>
          <text x="118" y="152" textAnchor="middle" style={{ opacity: on("serve") }} className="transition-opacity">
            10 × 15 ft
          </text>
        </g>
        <g style={{ opacity: on("court") }} className="fill-white font-sans text-[13px] font-semibold transition-opacity" pointerEvents="none">
          <text x="100" y="236" textAnchor="middle">44 ft</text>
          <text x="10" y="124" textAnchor="middle" transform="rotate(-90 10 124)">20 ft</text>
        </g>
      </svg>

      <div id={descId} aria-live="polite" className="mt-4">
        <p className="font-medium text-charcoal">{z.title}</p>
        <p className="text-[15px] text-zinc-600">{z.text}</p>
      </div>
    </div>
  );
}
