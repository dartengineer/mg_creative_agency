import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser, homeFor } from "@/lib/auth";
import { docContext, invoiceFor, invoices, isQuoteExpired, payments, quoteFor, canSeeInvoice } from "@/lib/billing";
import { isStaff } from "@/lib/users";
import { InvoiceDocument, QuoteDocument, ReceiptDocument } from "@/components/billing/Documents";
import { PrintButton } from "@/components/billing/BillingForms";

export const metadata: Metadata = { title: "Document", robots: { index: false } };

/** Clean, printable view of a quotation, invoice or receipt (Print → Save as PDF). */
export default async function PrintPage({ params }: PageProps<"/print/[kind]/[id]">) {
  const me = await requireUser();
  const { kind, id } = await params;
  const staffSide = isStaff(me);

  let doc: React.ReactNode = null;
  let back = homeFor(me);
  if (kind === "quote") {
    const q = await quoteFor(me, id);
    if (!q) notFound();
    const { client, project } = await docContext(q.client_id, q.project_id);
    doc = <QuoteDocument q={q} client={client} project={project} expired={isQuoteExpired(q)} />;
    back = staffSide ? `/admin/quotes/${q.id}` : `/portal/quotes/${q.id}`;
  } else if (kind === "invoice") {
    const inv = await invoiceFor(me, id);
    if (!inv) notFound();
    const [{ client, project }, confirmed] = await Promise.all([docContext(inv.client_id, inv.project_id), payments.find({ invoice_id: inv.id, status: "success" }, { order: "verified_at" })]);
    doc = <InvoiceDocument inv={inv} client={client} project={project} confirmed={confirmed} />;
    back = staffSide ? `/admin/invoices/${inv.id}` : `/portal/invoices/${inv.id}`;
  } else if (kind === "receipt") {
    const p = await payments.get(id);
    const inv = p ? await invoices.get(p.invoice_id) : null;
    if (!p || !inv || p.status !== "success" || !canSeeInvoice(me, inv)) notFound();
    const { client, project } = await docContext(inv.client_id, inv.project_id);
    doc = <ReceiptDocument p={p} inv={inv} client={client} project={project} />;
    back = staffSide ? `/admin/invoices/${inv.id}` : `/portal/invoices/${inv.id}`;
  } else notFound();

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 flex items-center justify-between gap-3 print:hidden">
          <Link href={back} className="text-sm font-medium text-ink/60 hover:text-brand-700">← Back</Link>
          <PrintButton className="rounded-full bg-brand-700 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-600" />
        </div>
        {doc}
      </div>
    </div>
  );
}
