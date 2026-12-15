import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { listOpenPlays } from "@/lib/data";
import { formatManila, formatPeso } from "@/lib/time";
import { photoFor } from "@/lib/photos";
import { Badge, EmptyState, PageHeading } from "@/components/ui";
import { LiveRefresh } from "@/components/live-refresh";
import { ListSkeleton } from "@/components/skeletons";

const dayFmt = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", weekday: "short" });
const dateFmt = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", day: "numeric", month: "short" });

async function Sessions() {
  await connection(); // "now" must be read per request, not at prerender
  const plays = await listOpenPlays(await createClient(), new Date().toISOString());
  if (plays.length === 0) {
    return <EmptyState title="No upcoming Open Play sessions">New sessions are posted here; check back soon.</EmptyState>;
  }
  return (
    <>
      <ul className="flex flex-col gap-3">
        {plays.map((p) => {
          const left = Math.max(p.max_players - p.taken, 0);
          const start = new Date(p.start_time);
          const state =
            p.status !== "open" ? (
              <Badge>Closed</Badge>
            ) : left === 0 ? (
              <Badge tone="danger">Full</Badge>
            ) : (
              <Badge tone="success">
                {left} of {p.max_players} spots left
              </Badge>
            );
          return (
            <li key={p.id}>
              <Link
                href={`/open-play/${p.id}`}
                className="group grid grid-cols-[auto_1fr_auto] items-center gap-5 rounded-lg border border-border bg-card p-4 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-border-strong sm:p-5"
              >
                <div className="relative size-20 overflow-hidden rounded-md bg-surface sm:h-20 sm:w-32">
                  {/* eslint-disable-next-line @next/next/no-img-element -- session cover, court cover or stand-in */}
                  <img
                    src={photoFor(p.court_id, p.image_url, p.courts?.image_url)}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute bottom-1.5 left-1.5 rounded bg-card/90 px-1.5 py-0.5 text-[11px] leading-tight font-medium">
                    {dayFmt.format(start)} {dateFmt.format(start)}
                  </span>
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-medium">{p.title}</h2>
                  <p className="text-[15px] text-muted-foreground">
                    {formatManila(start)} · {p.courts?.name} · {formatPeso(p.fee)} a slot
                  </p>
                  <div className="mt-2 flex items-center gap-2 sm:hidden">{state}</div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="hidden items-center gap-2 sm:flex">
                    <Users className="size-4 text-muted-foreground" aria-hidden="true" />
                    {state}
                  </span>
                  <ArrowRight className="size-5 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <LiveRefresh seconds={30} />
    </>
  );
}

export default function OpenPlayPage() {
  return (
    <>
      <PageHeading title="Open Play">Come alone or bring friends: reserve 1 to 4 slots and get paired on court.</PageHeading>
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <Sessions />
      </Suspense>
    </>
  );
}
