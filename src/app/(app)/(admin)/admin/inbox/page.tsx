import { requireAdmin } from "@/lib/auth/guards";
import { listMessages } from "@/lib/admin-data";
import { markMessageRead } from "@/actions/admin-inbox";
import { formatManila } from "@/lib/time";
import { ActionForm } from "@/components/action-form";
import { Badge, cardClass, mutedClass, PageHeading, linkClass } from "@/components/ui";
import { InstantSearch } from "@/components/instant-search";

export default async function AdminInboxPage() {
  const { supabase } = await requireAdmin();
  const messages = await listMessages(supabase);
  return (
    <>
      <PageHeading title="Inbox">Messages from the contact form.</PageHeading>
      {messages.length === 0 ? (
        <p className={mutedClass}>No messages yet.</p>
      ) : (
        <InstantSearch
          label="Search messages"
          placeholder="Search by name, email or message"
          items={messages.map((m) => ({
            id: m.id,
            text: `${m.name} ${m.email} ${m.message} ${m.status === "new" ? "new unread" : "read"}`,
            node: (
              <li data-testid="inbox-row" className={`${cardClass} flex flex-col gap-2`}>
                <div className="flex flex-wrap justify-between gap-2">
                  <p className="font-medium">
                    {m.name} · <a href={`mailto:${m.email}`} className={linkClass}>{m.email}</a>
                  </p>
                  <p className={`${mutedClass} flex items-center gap-2`}>
                    <span className="tabular-nums">{formatManila(new Date(m.created_at))}</span>
                    {m.status === "new" ? <Badge tone="success">New</Badge> : <Badge>Read</Badge>}
                  </p>
                </div>
                <p className="whitespace-pre-wrap text-[15px]">{m.message}</p>
                {m.status === "new" && (
                  <ActionForm action={markMessageRead} label="Mark read" variant="ghost" fields={{ id: m.id }} className="w-fit" />
                )}
              </li>
            ),
          }))}
        />
      )}
    </>
  );
}
