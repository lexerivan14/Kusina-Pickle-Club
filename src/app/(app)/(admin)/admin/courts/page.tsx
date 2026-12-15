import Link from "next/link";
import { requireAdmin } from "@/lib/auth/guards";
import { listVenuesWithCourts } from "@/lib/admin-data";
import { saveCourt, saveVenue } from "@/actions/admin-courts";
import { ActionForm } from "@/components/action-form";
import { CourtFields, VenueFields } from "@/components/admin-forms";
import { cardClass, mutedClass, PageHeading, linkClass } from "@/components/ui";
import { formatPeso } from "@/lib/time";

export default async function AdminCourtsPage() {
  const { supabase } = await requireAdmin();
  const venues = await listVenuesWithCourts(supabase);
  return (
    <>
      <PageHeading title="Venues and courts">Add venues, then courts inside them.</PageHeading>

      <section className={`${cardClass} mb-8`}>
        <h2 className="mb-3 text-lg font-medium">Add a venue</h2>
        <ActionForm action={saveVenue} label="Save venue">
          <VenueFields />
        </ActionForm>
      </section>

      <ul className="flex flex-col gap-6">
        {venues.map((v) => (
          <li key={v.id} data-testid="venue-card" className={cardClass}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">{v.name}</h2>
              <Link href={`/admin/venues/${v.id}`} className="text-sm underline">
                Edit venue
              </Link>
            </div>
            {v.address && <p className={mutedClass}>{v.address}</p>}
            <ul className="my-3 flex flex-col gap-1">
              {v.courts.map((c) => (
                <li key={c.id} className="text-sm">
                  <Link href={`/admin/courts/${c.id}`} className={linkClass}>
                    {c.name}
                  </Link>{" "}
                  <span className={mutedClass}>
                    {c.surface_type} · {formatPeso(c.hourly_rate)}/hr · {c.status}
                  </span>
                </li>
              ))}
              {v.courts.length === 0 && <li className={mutedClass}>No courts yet.</li>}
            </ul>
            <ActionForm action={saveCourt} label="Save court" fields={{ venueId: v.id }} className="grid gap-3 sm:grid-cols-3">
              <CourtFields />
            </ActionForm>
          </li>
        ))}
      </ul>
    </>
  );
}
