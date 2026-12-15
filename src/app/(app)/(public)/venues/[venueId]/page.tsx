import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getVenue, listCourts } from "@/lib/data";
import { formatPeso } from "@/lib/time";
import { Badge, EmptyState, PageHeading } from "@/components/ui";
import { ListSkeleton } from "@/components/skeletons";

async function Courts({ params }: { params: PageProps<"/venues/[venueId]">["params"] }) {
  const { venueId } = await params;
  await connection();
  const supabase = await createClient();
  const [venue, courts] = await Promise.all([getVenue(supabase, venueId), listCourts(supabase, venueId)]);
  if (!venue) notFound();
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted-foreground">
        <Link href="/venues" className="hover:text-foreground hover:underline">
          Venues
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{venue.name}</span>
      </nav>
      <PageHeading title={venue.name}>{venue.address || venue.description}</PageHeading>
      {courts.length === 0 ? (
        <EmptyState title="No courts at this venue yet" />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {courts.map((c) => {
            const down = c.status === "maintenance";
            return (
              <li key={c.id}>
                <Link
                  href={`/courts/${c.id}`}
                  className="group flex h-full items-center justify-between gap-4 rounded-lg border border-border bg-card p-5 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-border-strong"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-2xl font-medium">{c.name}</h2>
                      {down && <Badge tone="warning">Maintenance</Badge>}
                    </div>
                    <p className="text-[15px] text-muted-foreground">{c.surface_type}</p>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <p>
                      <span className="font-display text-2xl font-medium tabular-nums">{formatPeso(c.hourly_rate)}</span>
                      <span className="block text-[13px] text-muted-foreground">an hour</span>
                    </p>
                    <ArrowRight
                      className="size-5 text-primary transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function VenuePage({ params }: PageProps<"/venues/[venueId]">) {
  return (
    <Suspense fallback={<ListSkeleton rows={4} grid />}>
      <Courts params={params} />
    </Suspense>
  );
}
