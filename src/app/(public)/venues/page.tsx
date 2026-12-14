import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listVenues } from "@/lib/data";
import { cardClass, ghostButtonClass, mutedClass, PageHeading } from "@/components/ui";

async function Venues() {
  await connection();
  const venues = await listVenues(await createClient());
  if (venues.length === 0) return <p className={mutedClass}>No venues yet.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {venues.map((v) => (
        <li key={v.id} className={`${cardClass} flex items-center justify-between gap-4`}>
          <div>
            <h2 className="font-medium">{v.name}</h2>
            {v.address && <p className={mutedClass}>{v.address}</p>}
            {v.description && <p className={mutedClass}>{v.description}</p>}
          </div>
          <Link href={`/venues/${v.id}`} className={ghostButtonClass}>
            View courts
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function VenuesPage() {
  return (
    <>
      <PageHeading title="Venues">Choose a venue, then a court.</PageHeading>
      <Suspense fallback={<p className={mutedClass}>Loading…</p>}>
        <Venues />
      </Suspense>
    </>
  );
}
