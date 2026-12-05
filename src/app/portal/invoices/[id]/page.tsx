import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { docContext, invoiceFor, outstanding, payments } from "@/lib/billing";
import { startPaystack } from "@/lib/billing-actions";
import { paystackEnabled } from "@/lib/paystack";
import { naira } from "@/lib/money";
import { isoDay } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { InvoiceDocument } from "@/components/billing/Documents";
import { TransferNoticeForm } from "@/components/billing/BillingForms";

const FLASH: Record<string, { tone: string; text: string }> = {
  success: { tone: "bg-emerald-50 text-emerald-800 ring-emerald-200", text: "Payment received — thank you! Your receipt is below." },
  pending: { tone: "bg-amber-50 text-amber-800 ring-amber-200", text: "Your payment is still being processed. This page will update once Paystack confirms it." },
  failed: { tone: "bg-rose-50 text-rose-800 ring-rose-200", text: "The payment didn't go through. You haven't been charged — please try again." },
  init_error: { tone: "bg-rose-50 text-rose-800 ring-rose-200", text: "We couldn't open the payment page just now. Please try again in a moment." },
};

export default async function PortalInvoicePage({ params, searchParams }: PageProps<"/portal/invoices/[id]">) {
  const me = await requireUser(["client"]);
  const { id } = await params;
  const { payment, accepted } = await searchParams;
  const inv = await invoiceFor(me, id);
  if (!inv) notFound();
  const [{ client, project }, pays] = await Promise.all([docContext(inv.client_id, inv.project_id), payments.find({ invoice_id: inv.id }, { order: "created_at", desc: true })]);
  const confirmed = pays.filter((p) => p.status === "success");
  const claims = pays.filter((p) => p.status === "claimed");
  const due = outstanding(inv);
  const flash = typeof payment === "string" ? FLASH[payment] : undefined;
  const { billing } = await getSettings();
  const bank = billing.bank.accountNumber ? billing.bank : null;

  return (
    <div className="space-y-6">
      <Link href={`/portal/projects/${inv.project_id}`} className="text-sm font-medium text-ink/55 hover:text-brand-700">← {project?.title ?? "Project"}</Link>
      {accepted && <p className="rounded-2xl bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">Quotation accepted — thank you! Pay the deposit below and we&apos;ll get started.</p>}
      {flash && <p className={`rounded-2xl px-5 py-3 text-sm font-medium ring-1 ${flash.tone}`}>{flash.text}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <InvoiceDocument inv={inv} client={client} project={project} confirmed={confirmed} />
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {due > 0 ? (
            <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
              <p className="text-sm text-ink/60">Amount due</p>
              <p className="font-display text-3xl font-bold text-brand-900">{naira(due)}</p>

              {claims.length > 0 && (
                <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                  We&apos;ve received your notice of a {naira(claims.reduce((s, c) => s + c.amount, 0))} transfer and are confirming it. No need to pay again.
                </p>
              )}

              {paystackEnabled() && (
                <form action={startPaystack} className="mt-5">
                  <input type="hidden" name="invoice_id" value={inv.id} />
                  <button className="w-full rounded-xl bg-brand-700 py-3 text-sm font-semibold text-white hover:bg-brand-600">Pay {naira(due)} securely</button>
                  <p className="mt-2 text-center text-xs text-ink/45">Card, bank transfer or USSD via Paystack</p>
                </form>
              )}

              {bank && (
                <div className="mt-6 border-t border-black/5 pt-5">
                  <h2 className="font-display text-base font-semibold text-brand-900">{paystackEnabled() ? "Or pay by bank transfer" : "Pay by bank transfer"}</h2>
                  <dl className="mt-3 space-y-1 rounded-xl bg-slate-50 p-4 text-sm ring-1 ring-black/5">
                    <div className="flex justify-between gap-3"><dt className="text-ink/55">Bank</dt><dd className="font-medium">{bank.bankName}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-ink/55">Account number</dt><dd className="font-mono font-semibold">{bank.accountNumber}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-ink/55">Account name</dt><dd className="text-right font-medium">{bank.accountName}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-ink/55">Reference</dt><dd className="font-mono font-semibold">{inv.reference}</dd></div>
                  </dl>
                  <div className="mt-4">
                    <TransferNoticeForm invoiceId={inv.id} due={due} today={isoDay()} />
                  </div>
                </div>
              )}

              {!paystackEnabled() && !bank && (
                <p className="mt-4 text-sm text-ink/60">Our team will share payment details with you. Send us a message on the project page if you have any questions.</p>
              )}
            </section>
          ) : (
            <section className="rounded-3xl bg-white p-6 text-center ring-1 ring-black/5">
              <p className="font-display text-lg font-semibold text-emerald-700">{inv.status === "void" ? "This invoice was cancelled." : "Paid in full — thank you!"}</p>
            </section>
          )}

          {confirmed.length > 0 && (
            <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
              <h2 className="mb-3 font-display text-base font-semibold text-brand-900">Receipts</h2>
              <ul className="space-y-2">
                {confirmed.map((p) => (
                  <li key={p.id}>
                    <a href={`/print/receipt/${p.id}`} target="_blank" className="flex items-center justify-between rounded-xl bg-emerald-50/60 px-4 py-2.5 text-sm hover:bg-emerald-50">
                      <span className="font-mono text-xs">{p.receipt_number}</span>
                      <span className="font-semibold text-emerald-700">{naira(p.amount)} →</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <a href={`/print/invoice/${inv.id}`} target="_blank" className="block rounded-xl py-2.5 text-center text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-white">
            Print / Save as PDF
          </a>
        </aside>
      </div>
    </div>
  );
}
