import { requireAdmin } from "@/lib/auth/guards";
import { listPlayers } from "@/lib/admin-data";
import { formatManila } from "@/lib/time";
import { mutedClass, PageHeading, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui";
import { InstantSearch } from "@/components/instant-search";

export default async function AdminPlayersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const { supabase } = await requireAdmin();
  // The newest 100 players load once; the search filters them as you type.
  const players = await listPlayers(supabase, "");
  return (
    <>
      <PageHeading title="Players">Search by name, email or role.</PageHeading>
      {players.length === 0 ? (
        <p className={mutedClass}>No players yet.</p>
      ) : (
        <InstantSearch
          label="Search players"
          placeholder="Search players"
          initial={q}
          param="q"
          head={
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
          }
          items={players.map((p) => ({
            id: p.id,
            text: `${p.full_name ?? ""} ${p.email} ${p.role}`,
            node: (
              <TableRow data-testid="player-row">
                <TableCell className="font-medium">{p.full_name || "Unnamed player"}</TableCell>
                <TableCell className="text-muted-foreground">{p.email}</TableCell>
                <TableCell className="capitalize">{p.role}</TableCell>
                <TableCell className="tabular-nums text-muted-foreground">
                  {formatManila(new Date(p.created_at), { dateStyle: "medium" })}
                </TableCell>
              </TableRow>
            ),
          }))}
        />
      )}
    </>
  );
}
