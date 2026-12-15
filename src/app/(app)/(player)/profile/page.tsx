import { Suspense } from "react";
import { requireUser } from "@/lib/auth/guards";
import { getMyProfile } from "@/lib/data";
import { AvatarForm, ProfileForm } from "@/components/profile-forms";
import { ListSkeleton } from "@/components/skeletons";
import { mutedClass, PageHeading } from "@/components/ui";

async function Profile() {
  const { id, email, supabase } = await requireUser();
  const profile = await getMyProfile(supabase, id);
  const avatarUrl = profile?.avatar_url
    ? supabase.storage.from("avatars").getPublicUrl(profile.avatar_url).data.publicUrl
    : null;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="Your profile photo" className="size-20 rounded-full object-cover" />
        ) : (
          <div className="flex size-20 items-center justify-center rounded-full bg-surface text-2xl text-muted-foreground">
            {(profile?.full_name || email).charAt(0).toUpperCase()}
          </div>
        )}
        <p className={mutedClass}>{email}</p>
      </div>
      <ProfileForm fullName={profile?.full_name ?? ""} />
      <AvatarForm />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageHeading title="Profile" />
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <Profile />
      </Suspense>
    </>
  );
}
