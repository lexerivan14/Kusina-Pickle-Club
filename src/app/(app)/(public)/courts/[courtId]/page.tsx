import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOptionalUser } from "@/lib/auth/guards";
import { getCourt, getCourtBusy, getCourtDetails } from "@/lib/data";
import { formatPeso, hourlySlots, manilaDate, manilaWeekday, slotStatus, WEEKDAYS } from "@/lib/time";
import { BusyGrid, type GridSlot } from "@/components/busy-grid";
import { ListSkeleton } from "@/components/skeletons";
import { LiveRefresh } from "@/components/live-refresh";
import { cardClass, mutedClass, PageHeading, linkClass } from "@/components/ui";

const DAY_MS = 86_400_000;
const HORIZON_DAYS = 14;
const hhmm = (t: string) => t.slice(0, 5);

async function CourtContent({
  params,
  searchParams,
}: Pick<PageProps<"/courts/[courtId]">, "params" | "searchParams">) {
  const { courtId } = await params;
  const { date } = await searchParams;
  await connection(); // "now" must be read per request, not at prerender
  const now = new Date();
  const today = manilaDate(now);
  const days = Array.from({ length: HORIZON_DAYS }, (_, i) => manilaDate(new Date(now.getTime() + i * DAY_MS)));
  const day = typeof date === "string" && days.includes(date) ? date : today;

  const { id: userId, supabase } = await getOptionalUser();
  const court = await getCourt(supabase, courtId);
  if (!court) notFound();

  const [{ hours, photos }, busy] = await Promise.all([
    getCourtDetails(supabase, courtId),
    getCourtBusy(supabase, courtId, day),
  ]);

  const dayHours = hours.find((h) => h.weekday === manilaWeekday(day));
  const busyRanges = busy.map((b) => ({ start: new Date(b.start_time), end: new Date(b.end_time) }));
  const slots: GridSlot[] =
    dayHours && !dayHours.is_closed
      ? hourlySlots(day, hhmm(dayHours.open_time), hhmm(dayHours.close_time)).map((s) => {
          const status = slotStatus(s, busyRanges, now);
          const holder = busy.find((b) => new Date(b.start_time) < s.end && s.start < new Date(b.end_time));
          return {
            start: s.start.toISOString(),
            end: s.end.toISOString(),
            status,
            note: status === "busy" ? holder?.label : undefined,
          };
        })
      : [];

  const gallery = [
    ...(court.image_url && !photos.some((p) => p.url === court.image_url)
      ? [{ id: "main", url: court.image_url, alt: court.name }]
      : []),
    ...photos,
  ];
  const bookable = court.status === "active";

  return (
    <>
      <PageHeading title={court.name}>
        {court.venues?.name} · {court.surface_type} · {formatPeso(court.hourly_rate)} an hour
      </PageHeading>
      {court.description && <p className={`mb-4 ${mutedClass}`}>{court.description}</p>}

      <section aria-label="Photos" className="mb-6">
        {gallery.length === 0 ? (
          <p className={mutedClass}>No photos yet.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {gallery.map((p) => (
              <li key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.alt || court.name} className="aspect-video w-full rounded-lg object-cover" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Operating hours" className={`${cardClass} mb-6`}>
        <h2 className="mb-3 text-xl font-semibold">Operating hours</h2>
        <table data-testid="operating-hours" className="w-full text-sm">
          <tbody>
            {hours.map((h) => (
              <tr key={h.weekday} className="border-b border-border last:border-0">
                <th scope="row" className="py-2 pr-4 text-left font-normal text-muted-foreground">
                  {WEEKDAYS[h.weekday]}
                </th>
                <td className="py-2 text-right tabular-nums">{h.is_closed ? "Closed" : `${hhmm(h.open_time)} – ${hhmm(h.close_time)}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-label="Availability">
        <h2 className="mb-3 text-xl font-semibold">Availability</h2>
        <nav className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1 text-sm" aria-label="Choose a day">
          {days.map((d) => (
            <Link
              key={d}
              href={`/courts/${courtId}?date=${d}`}
              aria-current={d === day ? "date" : undefined}
              className={`shrink-0 rounded-md border px-3 py-2 tabular-nums transition-colors ${d === day ? "border-ink bg-ink font-medium text-background" : "border-border hover:border-ink/40"}`}
            >
              {new Date(`${d}T00:00:00Z`).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}
            </Link>
          ))}
        </nav>
        {!bookable ? (
          <p className="text-sm text-warning">This court is under maintenance and can&apos;t be booked.</p>
        ) : slots.length === 0 ? (
          <p className={mutedClass}>Closed on this day.</p>
        ) : (
          <BusyGrid courtId={court.id} slots={slots} hourlyRate={Number(court.hourly_rate)} canBook={Boolean(userId)} />
        )}
        {!userId && bookable && slots.length > 0 && (
          <p className={`mt-3 ${mutedClass}`}>
            <Link href={`/login?next=/courts/${court.id}`} className={linkClass}>
              Log in
            </Link>{" "}
            to book a slot.
          </p>
        )}
        <LiveRefresh seconds={30} />
      </section>
    </>
  );
}

export default function CourtPage({ params, searchParams }: PageProps<"/courts/[courtId]">) {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <CourtContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
