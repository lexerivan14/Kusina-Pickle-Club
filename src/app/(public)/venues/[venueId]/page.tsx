import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getVenue, listCourts } from "@/lib/data";
import { formatPeso } from "@/lib/time";
import { cardClass, mutedClass, PageHeading } from "@/components/ui";

async function Courts({ params }: { params: PageProps<"/venues/[venueId]">["params"] }) {
  const { venueId } = await params;
  await connection();
  const supabase = await createClient();
  const [venue, courts] = await Promise.all([getVenue(supabase, venueId), listCourts(supabase, venueId)]);
  if (!venue) notFound();
  return (
    <>
      <PageHeading title={venue.name}>{venue.address || venue.description}</PageHeading>
      <ul className="grid gap-3 sm:grid-cols-2">
        {courts.map((c) => (
          <li key={c.id} className={cardClass}>
            <Link href={`/courts/${c.id}`} className="font-medium underline">
              {c.name}
            </Link>
            <p className={mutedClass}>
              {c.surface_type} · {formatPeso(c.hourly_rate)}/hr
            </p>
            {c.status === "maintenance" && <p className="text-sm text-amber-700">Under maintenance</p>}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function VenuePage({ params }: PageProps<"/venues/[venueId]">) {
  return (
    <Suspense fallback={<p className={mutedClass}>Loading…</p>}>
      <Courts params={params} />
    </Suspense>
  );
}
