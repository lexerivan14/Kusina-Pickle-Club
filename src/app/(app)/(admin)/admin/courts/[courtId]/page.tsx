import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guards";
import { getCourtAdmin, listVenuesWithCourts } from "@/lib/admin-data";
import { deleteCourt, saveCourt, saveCourtHours, uploadCourtPhoto } from "@/actions/admin-courts";
import { ActionForm } from "@/components/action-form";
import { CourtFields, HoursEditor, PhotoManager } from "@/components/admin-forms";
import { cardClass, Field, inputClass, PageHeading, linkClass } from "@/components/ui";

export default async function AdminCourtPage({ params }: { params: Promise<{ courtId: string }> }) {
  const { courtId } = await params;
  const { supabase } = await requireAdmin();
  const [detail, venues] = await Promise.all([getCourtAdmin(supabase, courtId), listVenuesWithCourts(supabase)]);
  if (!detail) notFound();
  const { court, hours, photos } = detail;
  return (
    <>
      <PageHeading title={court.name}>
        <Link href="/admin/courts" className={linkClass}>
          Back to venues
        </Link>
      </PageHeading>

      <section className={`${cardClass} mb-6`}>
        <h2 className="mb-3 text-lg font-medium">Details</h2>
        <ActionForm action={saveCourt} label="Save court" fields={{ id: court.id }} className="grid gap-3 sm:grid-cols-3">
          <Field label="Venue">
            <select name="venueId" defaultValue={court.venue_id} className={inputClass}>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </Field>
          <CourtFields court={court} />
        </ActionForm>
      </section>

      <section className={`${cardClass} mb-6`}>
        <h2 className="mb-3 text-lg font-medium">Operating hours</h2>
        <ActionForm action={saveCourtHours} label="Save hours" fields={{ courtId: court.id }}>
          <HoursEditor hours={hours} />
        </ActionForm>
      </section>

      <section className={`${cardClass} mb-6`}>
        <h2 className="mb-3 text-lg font-medium">Photos</h2>
        <p className="mb-3 text-sm text-muted-foreground">The first photo is the cover.</p>
        <PhotoManager courtId={court.id} photos={photos} />
        <ActionForm action={uploadCourtPhoto} label="Upload photo" fields={{ courtId: court.id }} className="mt-4 flex max-w-sm flex-col gap-3">
          <Field label="Photo">
            <input name="photo" type="file" accept="image/png,image/jpeg,image/webp" required className={inputClass} />
          </Field>
        </ActionForm>
      </section>

      <ActionForm action={deleteCourt} label="Delete court" variant="ghost" fields={{ id: court.id }} className="max-w-sm" />
    </>
  );
}
