import { requireAdmin } from "@/lib/auth/guards";
import { listPlayers } from "@/lib/admin-data";
import { formatManila } from "@/lib/time";
import { buttonClass, cardClass, Field, inputClass, mutedClass, PageHeading } from "@/components/ui";

export default async function AdminPlayersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const { supabase } = await requireAdmin();
  const players = await listPlayers(supabase, q);
  return (
    <>
      <PageHeading title="Players">Search by name or email.</PageHeading>
      <form method="get" className="mb-6 flex max-w-lg items-end gap-2">
        <Field label="Search players" className="flex-1">
          <input name="q" defaultValue={q} className={inputClass} />
        </Field>
        <button type="submit" className={buttonClass}>
          Search
        </button>
      </form>
      {players.length === 0 ? (
        <p className={mutedClass}>No players match.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {players.map((p) => (
            <li key={p.id} data-testid="player-row" className={`${cardClass} flex flex-wrap justify-between gap-2`}>
              <div>
                <p className="font-medium">{p.full_name || "Unnamed player"}</p>
                <p className={mutedClass}>{p.email}</p>
              </div>
              <p className={mutedClass}>
                {p.role} · joined {formatManila(new Date(p.created_at), { dateStyle: "medium" })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
