import type { Metadata } from "next";
import { Suspense, type CSSProperties } from "react";
import { connection } from "next/server";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { listOpenPlays } from "@/lib/data";
import { formatManila, formatPeso } from "@/lib/time";
import { Mark } from "@/components/brand";
import { CourtCost, Countdown, KitchenCourt, SpotsMeter } from "@/components/home-widgets";
import { cn } from "@/lib/utils";

/*
  Home page: one narrow column on alabaster, a serif title, a fanned deck of cards,
  hairline rules between short sections. Plain React and Tailwind.
  Rates and hours come from supabase/seed.sql and are marked data-assumed until the
  club confirms them. The next Open Play card reads the live schedule.
*/

export const metadata: Metadata = {
  title: { absolute: "Kusina Pickle Club: pickleball courts in Metro Manila" },
  description: "Four pickleball courts for rent and Open Play sessions in Metro Manila. Open every day, 6:00 to 22:00.",
  openGraph: {
    title: "Kusina Pickle Club",
    description: "Four pickleball courts for rent and Open Play sessions in Metro Manila.",
    images: [{ url: "/share.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
};

/* ---------- Pieces ---------- */

function Rule() {
  return <div aria-hidden="true" className="mx-auto h-px w-10 bg-hairline-strong/60" />;
}

function Section({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="mx-auto w-full max-w-xl scroll-mt-24 px-6">
      <h2 id={`${id}-h`} className="mb-4 font-sans text-[15px] font-semibold tracking-normal text-charcoal">
        {label}
      </h2>
      {children}
    </section>
  );
}

function Body({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-4 text-[15px] leading-relaxed text-zinc-600", className)}>{children}</div>;
}

function Em({ children }: { children: React.ReactNode }) {
  return <span className="text-charcoal underline decoration-hairline-strong decoration-1 underline-offset-4">{children}</span>;
}

function PullLine({ children, cite }: { children: React.ReactNode; cite: string }) {
  return (
    <figure className="mx-auto max-w-lg px-6 text-center">
      <blockquote className="font-serif text-2xl leading-snug text-charcoal sm:text-[1.7rem]">{children}</blockquote>
      <figcaption className="mt-4 text-[13px] text-ash">{cite}</figcaption>
    </figure>
  );
}

const pill =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.98]";
const pillDark = cn(pill, "bg-charcoal text-white hover:bg-zinc-700");
const pillLine = cn(pill, "border border-hairline bg-white text-charcoal hover:border-hairline-strong");

/* ---------- The deck: five cards fanned under the title ---------- */

const mesh: CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(45deg, rgb(24 24 27 / 0.22) 0 1px, transparent 1px 9px), repeating-linear-gradient(-45deg, rgb(24 24 27 / 0.22) 0 1px, transparent 1px 9px)",
};
const dots: CSSProperties = {
  backgroundImage: "radial-gradient(rgb(133 77 14 / 0.45) 2.2px, transparent 2.6px)",
  backgroundSize: "14px 14px",
};
const stripes: CSSProperties = {
  backgroundImage: "repeating-linear-gradient(90deg, rgb(21 128 61 / 0.3) 0 2px, transparent 2px 10px)",
};
const lights: CSSProperties = {
  backgroundImage: "radial-gradient(rgb(254 249 195 / 0.9) 1.6px, transparent 2px)",
  backgroundSize: "18px 18px",
};

function CourtLines() {
  return (
    <svg viewBox="0 0 100 60" className="size-full" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="6" y="6" width="88" height="48" />
      <line x1="36" y1="6" x2="36" y2="54" />
      <line x1="64" y1="6" x2="64" y2="54" />
      <line x1="6" y1="30" x2="36" y2="30" />
      <line x1="64" y1="30" x2="94" y2="30" />
      <line x1="50" y1="2" x2="50" y2="58" strokeWidth="2.5" />
    </svg>
  );
}

const DECK = [
  { title: "Court Rental", href: "/venues", tone: "bg-court text-white", art: <CourtLines />, r: -9, y: 18 },
  { title: "Open Play", href: "/open-play", tone: "bg-optic text-optic-ink", style: dots, r: -4.5, y: 4 },
  { title: "The Kitchen", href: "#kitchen", tone: "bg-white text-charcoal ring-1 ring-hairline", style: mesh, r: 0, y: 0 },
  { title: "Two Surfaces", href: "#courts", tone: "bg-court-tint text-court-hover ring-1 ring-court-line", style: stripes, r: 4.5, y: 6 },
  { title: "Open till 22:00", href: "#visit", tone: "bg-charcoal text-white", style: lights, r: 9, y: 20 },
] as const;

function Deck() {
  return (
    <nav
      aria-label="What the club offers"
      className="group/deck mt-12 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 py-6 [scrollbar-width:none] sm:mt-16 sm:justify-center sm:gap-0 sm:overflow-visible sm:px-2 sm:py-0"
    >
      {DECK.map((c, i) => (
        <Link
          key={c.title}
          href={c.href}
          style={
            {
              "--r": `${c.r}deg`,
              "--y": `${c.y}px`,
              "--spread": `${(i - 2) * 18}px`,
              animationDelay: `${200 + i * 70}ms`,
              zIndex: i === 2 ? 3 : i === 1 || i === 3 ? 2 : 1,
            } as CSSProperties
          }
          className={cn(
            "relative flex h-48 w-36 shrink-0 animate-deal snap-center flex-col justify-between overflow-hidden rounded-xl p-3.5 shadow-[0_10px_30px_-12px_rgb(24_24_27/0.35)] sm:-mx-1.5 sm:h-56 sm:w-44 sm:p-4",
            "transition-[translate,rotate,box-shadow] duration-300 ease-out sm:translate-y-(--y) sm:rotate-(--r)",
            "group-hover/deck:translate-x-(--spread) hover:z-10! hover:-translate-y-3 hover:rotate-0 hover:shadow-[0_18px_40px_-14px_rgb(24_24_27/0.45)]",
            "focus-visible:z-10! focus-visible:-translate-y-3 focus-visible:rotate-0",
            c.tone,
          )}
        >
          <div className="h-16 rounded-md opacity-90 sm:h-24" style={"style" in c ? c.style : undefined}>
            {"art" in c ? c.art : null}
          </div>
          <span className="font-serif text-xl leading-tight sm:text-[1.4rem]">{c.title}</span>
        </Link>
      ))}
    </nav>
  );
}

/* ---------- A fanned stack of court photographs ---------- */

const PHOTOS = [
  { src: "/img/player-at-kitchen-800.jpg", alt: "A player at the kitchen line reaching for a low ball", r: -7 },
  { src: "/img/ball-on-line-800.jpg", alt: "A yellow ball resting where two court lines meet", r: -2 },
  { src: "/img/paddles-at-net-800.jpg", alt: "Two blue paddles and four balls at the net", r: 3 },
  { src: "/img/balls-in-bag-800.jpg", alt: "Yellow pickleballs in a mesh bag", r: 8 },
];

function PhotoFan() {
  return (
    <div className="group/fan my-12 flex justify-center">
      {PHOTOS.map((p, i) => (
        <div
          key={p.src}
          style={{ "--r": `${p.r}deg`, "--spread": `${(i - 1.5) * 22}px` } as CSSProperties}
          className="relative -mx-6 aspect-[4/5] w-32 shrink-0 overflow-hidden rounded-xl border-4 border-white bg-inset shadow-[0_12px_30px_-14px_rgb(24_24_27/0.4)] transition-[translate,rotate] duration-300 ease-out rotate-(--r) group-hover/fan:translate-x-(--spread) hover:z-10 hover:-translate-y-2 hover:rotate-0 sm:-mx-5 sm:w-44"
        >
          <Image src={p.src} alt={p.alt} fill sizes="(min-width: 640px) 176px, 128px" className="object-cover transition-transform duration-500 hover:scale-[1.03]" />
        </div>
      ))}
    </div>
  );
}

/* ---------- The next Open Play, live from the schedule ---------- */

async function NextOpenPlay() {
  await connection(); // "now" is read per request
  let play: Awaited<ReturnType<typeof listOpenPlays>>[number] | undefined;
  try {
    const plays = (await listOpenPlays(await createClient(), new Date().toISOString())).filter((p) => p.status === "open");
    play = plays.find((p) => p.taken < p.max_players) ?? plays[0];
  } catch {
    play = undefined;
  }

  if (!play) {
    return (
      <div className="rounded-2xl border border-dashed border-hairline-strong/70 bg-white p-6 text-[15px] text-zinc-600">
        No session is posted right now.{" "}
        <Link href="/open-play" className="font-medium text-court underline-offset-4 hover:underline">
          See Open Play dates
        </Link>
      </div>
    );
  }

  return (
    <Link
      href={`/open-play/${play.id}`}
      className="group block rounded-2xl border border-hairline bg-white p-5 shadow-[0_1px_2px_rgb(24_24_27/0.04)] transition-[border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-hairline-strong sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[13px] text-ash">Next Open Play</p>
          <p className="mt-0.5 font-medium text-charcoal">{play.title}</p>
          <p className="text-[13px] text-ash">
            <span className="tabular-nums">{formatManila(new Date(play.start_time))}</span> · {play.courts?.name} ·{" "}
            <span className="tabular-nums">{formatPeso(play.fee)}</span> a slot
          </p>
        </div>
        <ArrowRight className="mt-1 size-5 shrink-0 text-court transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </div>
      <p className="mt-5 font-serif text-3xl text-charcoal sm:text-4xl">
        <Countdown startIso={play.start_time} endIso={play.end_time} />
      </p>
      <div className="mt-5">
        <SpotsMeter taken={play.taken} max={play.max_players} />
      </div>
    </Link>
  );
}

/* ---------- Questions ---------- */

const FAQ = [
  {
    q: "How do I book a court?",
    a: "Create an account, pick a venue, a court and an hour. The club confirms each request, and its status shows on your dashboard.",
  },
  {
    q: "Can I cancel a booking?",
    a: "Yes. Cancel a pending or approved booking from your Bookings page any time before it starts.",
  },
  {
    q: "Do I need a group for Open Play?",
    a: "No. Reserve one to four slots, for yourself or with friends, and get paired on court.",
  },
  {
    q: "How long can I book a court for?",
    a: "One to four hours in a row, on any day the court has open hours.",
  },
  {
    q: "What is the difference between the courts?",
    a: "Courts 1 and 2 are hard courts. Courts 3 and 4 have a cushioned acrylic surface that is easier on the knees.",
  },
  {
    q: "How do I reach the club?",
    a: "Send a message from the Contact page. Replies go to the email you give.",
  },
];

/* ---------- Page ---------- */

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-col overflow-x-clip bg-alabaster text-charcoal">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-charcoal px-4 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between bg-alabaster/80 px-5 backdrop-blur-md sm:px-8">
        <Link href="/" aria-label="Kusina Pickle Club home" className="inline-flex size-11 items-center justify-center">
          <Mark className="size-6 fill-court" />
        </Link>
        <nav aria-label="Account" className="flex items-center gap-2">
          <Link href="/login" className="inline-flex h-11 items-center px-3 text-sm text-ash transition-colors hover:text-charcoal">
            Log in
          </Link>
          <Link href="/signup" className={cn(pillLine, "h-9 px-4")}>
            Sign up
          </Link>
        </nav>
      </header>

      <main id="main" className="flex flex-col gap-24 pb-24 sm:gap-28">
        {/* Hero */}
        <section aria-labelledby="hero-h" className="pt-32 text-center sm:pt-40">
          <div className="animate-rise">
            <Rule />
          </div>
          <h1 id="hero-h" className="mt-8 animate-rise px-6 font-serif text-5xl font-normal tracking-tight text-charcoal sm:text-6xl">
            Kusina Pickle Club
          </h1>
          <p className="mx-auto mt-5 max-w-sm animate-rise px-6 text-[15px] leading-relaxed text-zinc-600 [animation-delay:80ms]">
            Four pickleball courts in Metro Manila, open every day from{" "}
            <span className="tabular-nums" data-assumed>
              6:00 to 22:00
            </span>
            . Rent a court from <span className="tabular-nums" data-assumed>₱400</span> an hour, or join Open Play.
          </p>
          <div className="mt-7 flex animate-rise justify-center gap-2 px-6 [animation-delay:140ms]">
            <Link href="/venues" className={pillDark}>
              Book a court
            </Link>
            <Link href="/open-play" className={pillLine}>
              See Open Play
            </Link>
          </div>
          <Deck />
        </section>

        <Section id="about" label="The club">
          <Body>
            <p>
              Kusina is the kitchen: the <Em>seven feet</Em> on each side of the net where you can&apos;t volley. Most
              points are won or lost there, so we named the club after it.
            </p>
            <p>
              We rent four courts by the hour and run Open Play for anyone who wants a game without bringing a full
              four. Book online in about a minute; the club <Em>confirms every request</Em>, and you see its status on
              your dashboard.
            </p>
          </Body>
        </Section>

        <Rule />

        <PullLine cite="The non-volley zone rule, in one line">
          “You can stand in the kitchen. You just can&apos;t volley there.”
        </PullLine>

        <Rule />

        <Section id="courts" label="Courts">
          <Body>
            <p>
              Courts 1 and 2 are hard courts at{" "}
              <span className="tabular-nums text-charcoal" data-assumed>
                ₱400
              </span>{" "}
              an hour. Courts 3 and 4 have a cushioned acrylic surface at{" "}
              <span className="tabular-nums text-charcoal" data-assumed>
                ₱500
              </span>{" "}
              an hour. Book one to four hours at a time and split it with whoever you play with.
            </p>
          </Body>
          <PhotoFan />
          <CourtCost />
        </Section>

        <Rule />

        <Section id="open-play" label="Open Play">
          <Body className="mb-6">
            <p>
              Come alone or bring friends. Reserve one to four slots, get paired on court, and play for the session.
              Weeknight evenings are <span className="tabular-nums text-charcoal" data-assumed>₱150</span> a slot; weekend
              mornings <span className="tabular-nums text-charcoal" data-assumed>₱200</span>.
            </p>
          </Body>
          <Suspense fallback={<div className="h-52 animate-pulse rounded-2xl bg-inset" />}>
            <NextOpenPlay />
          </Suspense>
          <Link href="/open-play" className="group mt-4 inline-flex h-11 items-center gap-1.5 text-sm font-medium text-court">
            See every session
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </Section>

        <Rule />

        <Section id="kitchen" label="The kitchen">
          <Body className="mb-6">
            <p>
              A pickleball court is <Em>20 by 44 feet</Em>. The kitchen runs seven feet back from the net on both sides,
              and it shapes every rally: dink into it, wait at its line, never volley inside it. Pick a zone to see it.
            </p>
          </Body>
          <KitchenCourt />
        </Section>

        <Rule />

        <Section id="visit" label="Visit">
          <p className="font-serif text-5xl leading-none tracking-tight text-charcoal sm:text-6xl">Metro Manila</p>
          <dl className="mt-8 divide-y divide-hairline border-y border-hairline text-[15px]" data-assumed>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-600">Courts</dt>
              <dd className="tabular-nums">Every day, 6:00 to 22:00</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-600">Open Play</dt>
              <dd className="tabular-nums">Weeknights and weekend mornings</dd>
            </div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/venues" className={pillDark}>
              Book a court
            </Link>
            <Link href="/contact" className={pillLine}>
              Send a message
            </Link>
          </div>
        </Section>

        <Rule />

        <Section id="questions" label="Questions">
          <div className="border-t border-hairline">
            {FAQ.map((f) => (
              <details key={f.q} className="group border-b border-hairline [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium text-charcoal">
                  {f.q}
                  <Plus className="size-4 shrink-0 text-ash transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="-mt-1 pb-4 text-[15px] leading-relaxed text-zinc-600">{f.a}</p>
              </details>
            ))}
          </div>
        </Section>
      </main>

      <footer className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 px-6 pb-10 text-center text-[13px] text-ash">
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-1">
          {[
            ["Courts", "/venues"],
            ["Open Play", "/open-play"],
            ["Contact", "/contact"],
            ["Log in", "/login"],
          ].map(([label, href]) => (
            <Link key={href} href={href} className="inline-flex h-11 items-center px-2 transition-colors hover:text-charcoal">
              {label}
            </Link>
          ))}
        </nav>
        <p>© 2026 Kusina Pickle Club · Metro Manila · Photographs via Unsplash</p>
      </footer>
    </div>
  );
}
