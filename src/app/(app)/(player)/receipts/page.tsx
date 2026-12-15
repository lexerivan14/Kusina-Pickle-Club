import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { listMyReceipts } from "@/lib/data";
import { describeReceipt } from "@/lib/receipt";
import { formatManila, formatPeso } from "@/lib/time";
import { ListSkeleton } from "@/components/skeletons";
import { cardClass, ghostButtonClass, mutedClass, PageHeading } from "@/components/ui";

async function Receipts() {
  const { id, supabase } = await requireUser();
  const receipts = await listMyReceipts(supabase, id);
  if (receipts.length === 0) return <p className={mutedClass}>No receipts yet.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {receipts.map((r) => (
        <li key={r.id} className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <p className="font-medium">{r.reference_code}</p>
            <p className={mutedClass}>
              {describeReceipt(r).title} · {formatManila(new Date(r.issued_at), { dateStyle: "medium" })}
            </p>
          </div>
          <p className="font-medium">{formatPeso(r.amount)}</p>
          <Link href={`/receipts/${r.id}`} className={ghostButtonClass}>
            View receipt
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ReceiptsPage() {
  return (
    <>
      <PageHeading title="Receipts">Printable records of your bookings and Open Play sign-ups.</PageHeading>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <Receipts />
      </Suspense>
    </>
  );
}
