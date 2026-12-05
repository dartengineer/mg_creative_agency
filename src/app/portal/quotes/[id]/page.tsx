import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { docContext, invoices, isQuoteExpired, quoteFor, quotations } from "@/lib/billing";
import { naira } from "@/lib/money";
import { QuoteDocument } from "@/components/billing/Documents";
import { QuoteResponse } from "@/components/billing/BillingForms";

export default async function PortalQuotePage({ params }: PageProps<"/portal/quotes/[id]">) {
  const me = await requireUser(["client"]);
  const { id } = await params;
  // quoteFor only returns the client's own, non-draft quotations.
  const q = await quoteFor(me, id);
  if (!q) notFound();
  const [{ client, project }, versions, invs] = await Promise.all([
    docContext(q.client_id, q.project_id),
    quotations.find({ reference: q.reference }, { order: "version", desc: true }),
    invoices.find({ quotation_id: q.id }, { order: "created_at" }),
  ]);
  const expired = isQuoteExpired(q);
  const newer = versions.find((v) => v.version > q.version && v.status !== "draft");

  return (
    <div className="space-y-6">
      <Link href={`/portal/projects/${q.project_id}`} className="text-sm font-medium text-ink/55 hover:text-brand-700">← {project?.title ?? "Project"}</Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <QuoteDocument q={q} client={client} project={project} expired={expired} />
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            {q.status === "sent" && !expired ? (
              <>
                <h2 className="font-display text-lg font-semibold text-brand-900">Ready to go ahead?</h2>
                <p className="mb-5 mt-1 text-sm text-ink/60">
                  Total <b className="text-ink">{naira(q.total)}</b>
                  {q.deposit_percent > 0 && q.deposit_percent < 100 && <> — you&apos;ll pay the {q.deposit_percent}% deposit next.</>}
                </p>
                <QuoteResponse quoteId={q.id} clientName={me.name} />
              </>
            ) : q.status === "accepted" ? (
              <>
                <h2 className="font-display text-lg font-semibold text-emerald-700">Accepted — thank you!</h2>
                <ul className="mt-4 space-y-2">
                  {invs.map((i) => (
                    <li key={i.id}>
                      <Link href={`/portal/invoices/${i.id}`} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium text-brand-700 ring-1 ring-black/5 hover:bg-brand-50">
                        {i.title} <span>{naira(i.amount)} →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : newer ? (
              <p className="text-sm text-ink/70">
                There&apos;s an updated version of this quotation.{" "}
                <Link href={`/portal/quotes/${newer.id}`} className="font-semibold text-brand-700 underline">See the latest version →</Link>
              </p>
            ) : expired ? (
              <p className="text-sm text-ink/70">This quotation expired on {q.valid_until}. Send us a message on the project page and we&apos;ll update it.</p>
            ) : q.status === "declined" ? (
              <p className="text-sm text-ink/70">You asked for changes. We&apos;ll send an updated quotation soon.</p>
            ) : (
              <p className="text-sm text-ink/70">This quotation is no longer current. We&apos;ll be in touch with an update.</p>
            )}
          </section>
          <a href={`/print/quote/${q.id}`} target="_blank" className="block rounded-xl py-2.5 text-center text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-white">
            Print / Save as PDF
          </a>
        </aside>
      </div>
    </div>
  );
}
