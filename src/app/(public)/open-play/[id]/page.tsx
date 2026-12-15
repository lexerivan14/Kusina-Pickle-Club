import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOptionalUser } from "@/lib/auth/guards";
import { getMyEntry, getOpenPlay } from "@/lib/data";
import { formatManila, formatPeso } from "@/lib/time";
import { joinOpenPlay, leaveOpenPlay } from "@/actions/open-play";
import { ActionForm } from "@/components/action-form";
import { LiveRefresh } from "@/components/live-refresh";
import { cardClass, inputClass, mutedClass, PageHeading } from "@/components/ui";
import { MAX_OPEN_PLAY_SLOTS } from "@/lib/schemas/player";

async function Detail({ params }: { params: PageProps<"/open-play/[id]">["params"] }) {
  const { id } = await params;
  const { id: userId, supabase } = await getOptionalUser();
  const found = await getOpenPlay(supabase, id);
  if (!found) notFound();
  const { play, roster, taken } = found;
  const mine = userId ? await getMyEntry(supabase, userId, id) : null;

  const left = Math.max(play.max_players - taken, 0);
  const ended = new Date(play.end_time) <= new Date();
  const open = play.status === "open" && !ended;
  const maxSlots = Math.min(MAX_OPEN_PLAY_SLOTS, left);

  return (
    <>
      <PageHeading title={play.title}>
        {formatManila(new Date(play.start_time))} · {play.courts?.name} · {formatPeso(play.fee)}/slot
      </PageHeading>

      {play.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={play.image_url} alt={play.title} className="mb-4 aspect-video w-full rounded-md object-cover" />
      )}
      <p className="mb-4 text-sm">
        Spots left: <strong data-testid="spots-left">{left}</strong> of {play.max_players}
      </p>

      <section className={`${cardClass} mb-6`}>
        {mine ? (
          <div className="flex flex-col gap-3">
            <p>
              You joined with {mine.slots_reserved} slot{mine.slots_reserved > 1 ? "s" : ""}.
            </p>
            {open && (
              <ActionForm action={leaveOpenPlay} fields={{ id: mine.id }} label="Leave Open Play" variant="ghost" />
            )}
          </div>
        ) : !open ? (
          <p className={mutedClass}>This session is closed for sign-ups.</p>
        ) : !userId ? (
          <Link href={`/login?next=/open-play/${play.id}`} className="underline">
            Log in to join
          </Link>
        ) : left === 0 ? (
          <p className={mutedClass}>This session is full.</p>
        ) : (
          <ActionForm action={joinOpenPlay} fields={{ openPlayId: play.id }} label="Join Open Play">
            <label className="flex flex-col gap-1 text-sm">
              Slots
              <select name="slots" defaultValue="1" className={inputClass}>
                {Array.from({ length: maxSlots }, (_, n) => n + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </ActionForm>
        )}
      </section>

      <section aria-label="Roster">
        <h2 className="mb-2 font-medium">Roster</h2>
        {roster.length === 0 ? (
          <p className={mutedClass}>Nobody yet. Be the first!</p>
        ) : (
          <ul data-testid="roster" className="flex flex-col gap-1 text-sm">
            {roster.map((r, i) => (
              <li key={i}>
                {r.display_name}
                {r.slots_reserved > 1 && <span className={mutedClass}> +{r.slots_reserved - 1}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <LiveRefresh seconds={15} />
    </>
  );
}

export default function OpenPlayDetailPage({ params }: PageProps<"/open-play/[id]">) {
  return (
    <Suspense fallback={<p className={mutedClass}>Loading…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}
