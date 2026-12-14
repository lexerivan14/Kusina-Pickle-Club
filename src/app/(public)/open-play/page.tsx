import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listOpenPlays } from "@/lib/data";
import { formatManila, formatPeso } from "@/lib/time";
import { cardClass, ghostButtonClass, mutedClass, PageHeading } from "@/components/ui";
import { LiveRefresh } from "@/components/live-refresh";

async function Sessions() {
  await connection(); // "now" must be read per request, not at prerender
  const plays = await listOpenPlays(await createClient(), new Date().toISOString());
  if (plays.length === 0) return <p className={mutedClass}>No upcoming Open Play sessions.</p>;
  return (
    <>
    <ul className="flex flex-col gap-3">
      {plays.map((p) => {
        const left = Math.max(p.max_players - p.taken, 0);
        return (
          <li key={p.id} className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
            <div>
              <Link href={`/open-play/${p.id}`} className="font-medium underline">
                {p.title}
              </Link>
              <p className={mutedClass}>
                {formatManila(new Date(p.start_time))} · {p.courts?.name} · {formatPeso(p.fee)}/slot
              </p>
            </div>
            <p className="text-sm">
              {p.status !== "open" ? "Closed" : left === 0 ? "Full" : `${left} of ${p.max_players} spots left`}
            </p>
            <Link href={`/open-play/${p.id}`} className={ghostButtonClass}>
              Details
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
      <PageHeading title="Open Play">Drop in and play. Reserve 1 to 4 slots for your group.</PageHeading>
      <Suspense fallback={<p className={mutedClass}>Loading…</p>}>
        <Sessions />
      </Suspense>
    </>
  );
}
