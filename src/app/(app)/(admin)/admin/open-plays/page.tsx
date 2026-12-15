import Link from "next/link";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminOpenPlay, listAdminOpenPlays, listCourtOptions } from "@/lib/admin-data";
import { cancelOpenPlay, saveOpenPlay } from "@/actions/admin-open-plays";
import { formatManila, formatPeso, manilaDate, manilaTime } from "@/lib/time";
import { ActionForm } from "@/components/action-form";
import { cardClass, Field, inputClass, mutedClass, PageHeading } from "@/components/ui";

export default async function AdminOpenPlaysPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const { supabase } = await requireAdmin();
  const now = new Date();
  const [plays, courts, editing] = await Promise.all([
    listAdminOpenPlays(supabase, now.toISOString()),
    listCourtOptions(supabase),
    edit ? getAdminOpenPlay(supabase, edit) : Promise.resolve(null),
  ]);
  return (
    <>
      <PageHeading title="Open Play">Schedule sessions. Overlaps with bookings, blocks and other sessions are refused.</PageHeading>

      <section className={`${cardClass} mb-8`}>
        <h2 className="mb-3 text-lg font-medium">{editing ? `Edit ${editing.title}` : "New session"}</h2>
        <ActionForm
          key={editing?.id ?? "new"}
          action={saveOpenPlay}
          label="Save open play"
          fields={editing ? { id: editing.id } : {}}
          className="grid gap-3 sm:grid-cols-3"
        >
          <Field label="Title" className="sm:col-span-2">
            <input name="title" defaultValue={editing?.title} required maxLength={100} className={inputClass} />
          </Field>
          <Field label="Court">
            <select name="courtId" defaultValue={editing?.court_id} required className={inputClass}>
              {courts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input type="date" name="date" defaultValue={editing ? manilaDate(new Date(editing.start_time)) : undefined} required className={inputClass} />
          </Field>
          <Field label="Start">
            <input type="time" name="startTime" defaultValue={editing ? manilaTime(new Date(editing.start_time)) : undefined} required className={inputClass} />
          </Field>
          <Field label="End">
            <input type="time" name="endTime" defaultValue={editing ? manilaTime(new Date(editing.end_time)) : undefined} required className={inputClass} />
          </Field>
          <Field label="Max players">
            <input type="number" name="maxPlayers" min={1} max={100} step={1} defaultValue={editing?.max_players ?? 12} required className={inputClass} />
          </Field>
          <Field label="Fee">
            <input type="number" name="fee" min={0} step="0.01" defaultValue={editing?.fee ?? 0} required className={inputClass} />
          </Field>
          <Field label="Cover image">
            <input type="file" name="image" accept="image/png,image/jpeg,image/webp" className={inputClass} />
          </Field>
        </ActionForm>
        {editing && (
          <Link href="/admin/open-plays" className="mt-3 inline-block text-sm underline">
            Stop editing
          </Link>
        )}
      </section>

      <h2 className="mb-3 text-lg font-medium">Upcoming sessions</h2>
      {plays.length === 0 ? (
        <p className={mutedClass}>No upcoming sessions.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {plays.map((p) => (
            <li key={p.id} data-testid="admin-open-play" className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
              <div>
                <p className="font-medium">
                  {p.title}{" "}
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted-foreground">
                    {p.status === "cancelled" ? "Cancelled" : p.status === "closed" ? "Closed" : "Open"}
                  </span>
                </p>
                <p className={mutedClass}>
                  {formatManila(new Date(p.start_time))} · {p.courts?.name} · {p.max_players} players · {formatPeso(p.fee)}
                </p>
              </div>
              {p.status !== "cancelled" && (
                <div className="flex items-center gap-3">
                  <Link href={`/admin/open-plays?edit=${p.id}`} className="text-sm underline">
                    Edit
                  </Link>
                  <ActionForm action={cancelOpenPlay} label="Cancel session" variant="ghost" fields={{ id: p.id }} className="contents" />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
