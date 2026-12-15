import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guards";
import { getVenueAdmin } from "@/lib/admin-data";
import { deleteVenue, saveVenue } from "@/actions/admin-courts";
import { ActionForm } from "@/components/action-form";
import { VenueFields } from "@/components/admin-forms";
import { PageHeading, linkClass } from "@/components/ui";

export default async function AdminVenuePage({ params }: { params: Promise<{ venueId: string }> }) {
  const { venueId } = await params;
  const { supabase } = await requireAdmin();
  const venue = await getVenueAdmin(supabase, venueId);
  if (!venue) notFound();
  return (
    <>
      <PageHeading title={venue.name}>
        <Link href="/admin/courts" className={linkClass}>
          Back to venues
        </Link>
      </PageHeading>
      <ActionForm action={saveVenue} label="Save venue" fields={{ id: venue.id }} className="mb-8 flex max-w-lg flex-col gap-3">
        <VenueFields venue={venue} />
      </ActionForm>
      <ActionForm action={deleteVenue} label="Delete venue" variant="ghost" fields={{ id: venue.id }} className="max-w-lg" />
    </>
  );
}
