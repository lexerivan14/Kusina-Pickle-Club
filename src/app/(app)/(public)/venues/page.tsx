import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { listVenues } from "@/lib/data";
import { EmptyState, PageHeading } from "@/components/ui";
import { ListSkeleton } from "@/components/skeletons";

const PHOTOS = ["/img/ball-on-line-800.jpg", "/img/paddles-at-net-800.jpg", "/img/player-at-kitchen-800.jpg"];

async function Venues() {
  await connection();
  const venues = await listVenues(await createClient());
  if (venues.length === 0) {
    return <EmptyState title="No venues yet">Courts appear here once the club adds a venue.</EmptyState>;
  }
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {venues.map((v, i) => (
        <li key={v.id}>
          <Link
            href={`/venues/${v.id}`}
            className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-background transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-ink/30"
          >
            <div className="aspect-[4/3] overflow-hidden bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element -- static stand-in photograph */}
              <img
                src={PHOTOS[i % PHOTOS.length]}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              <h2 className="font-display text-2xl font-medium">{v.name}</h2>
              {v.address && (
                <p className="inline-flex items-center gap-1.5 text-[15px] text-muted-foreground">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  {v.address}
                </p>
              )}
              {v.description && <p className="text-[15px] text-muted-foreground">{v.description}</p>}
              <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[15px] font-medium text-primary">
                See the courts
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function VenuesPage() {
  return (
    <>
      <PageHeading title="Book a court">Choose a venue, then a court and an hour. The club confirms each request.</PageHeading>
      <Suspense fallback={<ListSkeleton rows={3} grid />}>
        <Venues />
      </Suspense>
    </>
  );
}
