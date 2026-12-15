import { requireAdmin } from "@/lib/auth/guards";
import { listPlayers } from "@/lib/admin-data";
import { formatManila } from "@/lib/time";
import {
  buttonClass,
  Field,
  inputClass,
  mutedClass,
  PageHeading,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";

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
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {players.map((p) => (
              <TableRow key={p.id} data-testid="player-row">
                <TableCell className="font-medium">{p.full_name || "Unnamed player"}</TableCell>
                <TableCell className="text-muted-foreground">{p.email}</TableCell>
                <TableCell className="capitalize">{p.role}</TableCell>
                <TableCell className="tabular-nums text-muted-foreground">
                  {formatManila(new Date(p.created_at), { dateStyle: "medium" })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
