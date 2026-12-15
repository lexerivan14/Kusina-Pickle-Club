import { Suspense } from "react";
import { getOptionalUser } from "@/lib/auth/guards";
import { getMyProfile } from "@/lib/data";
import { ContactForm } from "@/components/contact-form";
import { ListSkeleton } from "@/components/skeletons";
import { PageHeading } from "@/components/ui";

async function Form() {
  const { id, supabase } = await getOptionalUser();
  const profile = id ? await getMyProfile(supabase, id) : null;
  return <ContactForm name={profile?.full_name} email={profile?.email} />;
}

export default function ContactPage() {
  return (
    <>
      <PageHeading title="Contact us">Questions about courts, Open Play or payments? Send us a note.</PageHeading>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <Form />
      </Suspense>
    </>
  );
}
