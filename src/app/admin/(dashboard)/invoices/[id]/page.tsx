import Link from "next/link";
import { notFound } from "next/navigation";
import { requireManager } from "@/lib/auth";
import { PAYMENT_METHOD_LABELS, docContext, invoices, outstanding, payments } from "@/lib/billing";
import { rejectClaim, verifyClaim, voidInvoice } from "@/lib/billing-actions";
import { koboToInput, naira } from "@/lib/money";
import { formatDateTime, isoDay } from "@/lib/format";
import { InvoiceDocument } from "@/components/billing/Documents";
import { RecordPaymentForm } from "@/components/billing/BillingForms";
import { InvoiceStatusBadge, PaymentStatusBadge } from "@/components/StatusBadge";

const input = "block w-full rounded-xl border-0 bg-slate-50 px-3 py-2 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600";

export default async function AdminInvoicePage({ params }: PageProps<"/admin/invoices/[id]">) {
  await requireManager();
  const { id } = await params;
  const inv = await invoices.get(id);
  if (!inv) notFound();
  const [{ client, project }, pays] = await Promise.all([docContext(inv.client_id, inv.project_id), payments.find({ invoice_id: inv.id }, { order: "created_at", desc: true })]);
  const due = outstanding(inv);
  const claims = pays.filter((p) => p.status === "claimed");
  const confirmed = pays.filter((p) => p.status === "success");

  return (
    <div className="space-y-6">
      <Link href={`/admin/projects/${inv.project_id}`} className="text-sm font-medium text-ink/55 hover:text-brand-700">← {project?.title ?? "Project"}</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">
          Invoice <span className="font-mono text-2xl">{inv.reference}</span>
        </h1>
        <InvoiceStatusBadge status={inv.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <InvoiceDocument inv={inv} client={client} project={project} confirmed={confirmed} />

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {claims.map((c) => (
            <section key={c.id} className="rounded-3xl bg-amber-50 p-6 ring-1 ring-amber-200">
              <h2 className="font-display text-base font-semibold text-amber-900">Payment notice to check</h2>
              <p className="mt-1 text-sm text-amber-900/80">
                Client says they sent <b>{naira(c.amount)}</b> by bank transfer on {c.paid_on ?? "—"}
                {c.payer_note && <> ({c.payer_note})</>}. Check your bank account before confirming.
              </p>
              <form action={verifyClaim} className="mt-4 space-y-2">
                <input type="hidden" name="payment_id" value={c.id} />
                <label className="block text-xs font-medium text-amber-900/70">
                  Amount actually received (₦)
                  <input name="amount" defaultValue={koboToInput(c.amount)} inputMode="decimal" className={`${input} mt-1 bg-white`} />
                </label>
                <input name="admin_note" placeholder="Bank reference (optional)" className={`${input} bg-white`} />
                <button className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500">Confirm received</button>
              </form>
              <form action={rejectClaim} className="mt-3 space-y-2">
                <input type="hidden" name="payment_id" value={c.id} />
                <input name="reason" placeholder="Reason, e.g. not in our account yet" className={`${input} bg-white`} />
                <button className="w-full rounded-xl py-2 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50">Not received</button>
              </form>
            </section>
          ))}

          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-ink/60">Invoice total</dt><dd className="font-medium">{naira(inv.amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/60">Confirmed paid</dt><dd className="font-medium text-emerald-700">{naira(inv.amount_paid)}</dd></div>
              <div className="flex justify-between border-t border-black/5 pt-2 font-display text-lg font-bold text-brand-900"><dt>Outstanding</dt><dd>{naira(due)}</dd></div>
            </dl>
            <a href={`/print/invoice/${inv.id}`} target="_blank" className="mt-4 block w-full rounded-xl py-2.5 text-center text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50">
              Print / PDF
            </a>
          </section>

          {due > 0 && (
            <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
              <h2 className="mb-1 font-display text-base font-semibold text-brand-900">Record a payment</h2>
              <p className="mb-4 text-xs text-ink/50">For money you&apos;ve confirmed in your account (transfer, cash, POS). Paystack payments are recorded automatically.</p>
              <RecordPaymentForm invoiceId={inv.id} due={due} today={isoDay()} />
            </section>
          )}

          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-3 font-display text-base font-semibold text-brand-900">Payment history</h2>
            {pays.length === 0 ? (
              <p className="text-sm text-ink/45">No payments yet.</p>
            ) : (
              <ul className="space-y-3">
                {pays.map((p) => (
                  <li key={p.id} className="text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{naira(p.amount)}</span>
                      <PaymentStatusBadge status={p.status} />
                    </div>
                    <p className="text-xs text-ink/50">
                      {PAYMENT_METHOD_LABELS[p.method]} · {formatDateTime(p.created_at)}
                      {p.verified_by && <> · by {p.verified_by}</>}
                    </p>
                    {p.admin_note && <p className="text-xs text-ink/50">{p.admin_note}</p>}
                    {p.receipt_number && (
                      <a href={`/print/receipt/${p.id}`} target="_blank" className="text-xs font-semibold text-brand-700 hover:underline">
                        Receipt {p.receipt_number} →
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {inv.status === "unpaid" && confirmed.length === 0 && claims.length === 0 && (
            <form action={voidInvoice}>
              <input type="hidden" name="invoice_id" value={inv.id} />
              <button className="text-sm font-semibold text-ink/45 hover:text-rose-600">Void this invoice</button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
