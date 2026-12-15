import { requireAdmin } from "@/lib/auth/guards";
import { listMessages } from "@/lib/admin-data";
import { markMessageRead } from "@/actions/admin-inbox";
import { formatManila } from "@/lib/time";
import { ActionForm } from "@/components/action-form";
import { cardClass, mutedClass, PageHeading, linkClass } from "@/components/ui";

export default async function AdminInboxPage() {
  const { supabase } = await requireAdmin();
  const messages = await listMessages(supabase);
  return (
    <>
      <PageHeading title="Inbox">Messages from the contact form.</PageHeading>
      {messages.length === 0 ? (
        <p className={mutedClass}>No messages yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {messages.map((m) => (
            <li key={m.id} data-testid="inbox-row" className={`${cardClass} flex flex-col gap-2`}>
              <div className="flex flex-wrap justify-between gap-2">
                <p className="font-medium">
                  {m.name} · <a href={`mailto:${m.email}`} className={linkClass}>{m.email}</a>
                </p>
                <p className={mutedClass}>
                  {formatManila(new Date(m.created_at))} · {m.status === "new" ? "New" : "Read"}
                </p>
              </div>
              <p className="whitespace-pre-wrap text-sm">{m.message}</p>
              {m.status === "new" && (
                <ActionForm action={markMessageRead} label="Mark read" variant="ghost" fields={{ id: m.id }} className="w-fit" />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
