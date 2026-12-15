import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { getMyReceipt } from "@/lib/data";
import { describeReceipt } from "@/lib/receipt";
import { formatManila, formatPeso } from "@/lib/time";
import { PrintButton } from "@/components/print-button";
import { ListSkeleton } from "@/components/skeletons";
import { mutedClass } from "@/components/ui";

async function ReceiptView({ params }: { params: PageProps<"/receipts/[id]">["params"] }) {
  const { id } = await params;
  const user = await requireUser();
  const receipt = await getMyReceipt(user.supabase, user.id, id);
  if (!receipt) notFound();
  const d = describeReceipt(receipt);

  return (
    <>
      <div className="no-print mb-4">
        <PrintButton />
      </div>
      <article data-testid="receipt" className="receipt rounded-lg border border-border bg-card p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Receipt</h1>
        <p className={mutedClass}>Kusina Pickle Club</p>
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt>Reference</dt>
          <dd data-testid="receipt-reference" className="font-mono">
            {receipt.reference_code}
          </dd>
          <dt>Issued</dt>
          <dd>{formatManila(new Date(receipt.issued_at))}</dd>
          <dt>For</dt>
          <dd>{d.title}</dd>
          <dt>When</dt>
          <dd>{d.when}</dd>
          {"detail" in d && d.detail && (
            <>
              <dt>Reserved</dt>
              <dd>{d.detail}</dd>
            </>
          )}
          <dt>Status</dt>
          <dd className="capitalize">{d.status}</dd>
          <dt className="font-medium">Amount</dt>
          <dd className="font-medium">{formatPeso(receipt.amount)}</dd>
        </dl>
      </article>
    </>
  );
}

export default function ReceiptPage({ params }: PageProps<"/receipts/[id]">) {
  return (
    <Suspense fallback={<ListSkeleton rows={3} />}>
      <ReceiptView params={params} />
    </Suspense>
  );
}
