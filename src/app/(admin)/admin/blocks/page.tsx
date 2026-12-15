import { requireAdmin } from "@/lib/auth/guards";
import { listBlocks, listCourtOptions } from "@/lib/admin-data";
import { createBlock, removeBlock } from "@/actions/admin-blocks";
import { formatManila } from "@/lib/time";
import { ActionForm } from "@/components/action-form";
import { cardClass, Field, inputClass, mutedClass, PageHeading } from "@/components/ui";

export default async function AdminBlocksPage() {
  const { supabase } = await requireAdmin();
  const [blocks, courts] = await Promise.all([
    listBlocks(supabase, new Date().toISOString()),
    listCourtOptions(supabase),
  ]);
  return (
    <>
      <PageHeading title="Court blocks">Close a court for maintenance or a private event. Times are Manila time.</PageHeading>

      <section className={`${cardClass} mb-8`}>
        <ActionForm action={createBlock} label="Create block" className="grid gap-3 sm:grid-cols-2">
          <Field label="Court">
            <select name="courtId" required className={inputClass}>
              {courts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Reason">
            <input name="reason" maxLength={200} placeholder="Maintenance, private event…" className={inputClass} />
          </Field>
          <Field label="Start">
            <input type="datetime-local" name="start" required className={inputClass} />
          </Field>
          <Field label="End">
            <input type="datetime-local" name="end" required className={inputClass} />
          </Field>
        </ActionForm>
      </section>

      <h2 className="mb-3 text-lg font-medium">Upcoming blocks</h2>
      {blocks.length === 0 ? (
        <p className={mutedClass}>No upcoming blocks.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {blocks.map((b) => (
            <li key={b.id} data-testid="block-row" className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
              <div>
                <p className="font-medium">
                  {b.courts?.name} · {b.reason || "No reason given"}
                </p>
                <p className={mutedClass}>
                  {formatManila(new Date(b.start_time))} to {formatManila(new Date(b.end_time))}
                </p>
              </div>
              <ActionForm action={removeBlock} label="Remove block" variant="ghost" fields={{ id: b.id }} className="contents" />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
