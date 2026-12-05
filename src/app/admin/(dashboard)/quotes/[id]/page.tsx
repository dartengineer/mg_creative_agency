import Link from "next/link";
import { notFound } from "next/navigation";
import { requireManager } from "@/lib/auth";
import { docContext, isQuoteExpired, quotations } from "@/lib/billing";
import { deleteDraftQuote, reviseQuote, sendQuote, withdrawQuote } from "@/lib/billing-actions";
import { naira } from "@/lib/money";
import { formatDateTime } from "@/lib/format";
import { QuoteDocument } from "@/components/billing/Documents";
import { QuoteEditor } from "@/components/billing/Editors";
import { QuoteStatusBadge } from "@/components/StatusBadge";

export default async function AdminQuotePage({ params, searchParams }: PageProps<"/admin/quotes/[id]">) {
  await requireManager();
  const { id } = await params;
  const { sent, saved } = await searchParams;
  const q = await quotations.get(id);
  if (!q) notFound();
  const [{ client, project }, versions] = await Promise.all([docContext(q.client_id, q.project_id), quotations.find({ reference: q.reference }, { order: "version", desc: true })]);
  const expired = isQuoteExpired(q);
  const latest = versions[0]?.id === q.id;
  const hasDraft = versions.some((v) => v.status === "draft");

  return (
    <div className="space-y-6">
      <Link href={`/admin/projects/${q.project_id}`} className="text-sm font-medium text-ink/55 hover:text-brand-700">← {project?.title ?? "Project"}</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">
          Quotation <span className="font-mono text-2xl">{q.reference}</span>
          {q.version > 1 && <span className="ml-2 text-lg text-ink/45">v{q.version}</span>}
        </h1>
        <QuoteStatusBadge status={q.status} expired={expired} />
      </div>

      {sent && <p className="rounded-2xl bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">Sent. The client has a message with a link, and can accept it in their portal.</p>}
      {saved && q.status === "draft" && <p className="rounded-2xl bg-slate-100 px-5 py-3 text-sm text-ink/70">Draft saved — the client can&apos;t see it until you send it.</p>}

      {q.status === "draft" ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <QuoteEditor
            projectId={q.project_id}
            defaults={{ ...q, quote_id: q.id, valid_until: q.valid_until ?? "" }}
          />
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <section className="rounded-3xl bg-white p-6 text-sm ring-1 ring-black/5">
              <p className="text-ink/60">Saved total</p>
              <p className="font-display text-2xl font-bold text-brand-900">{naira(q.total)}</p>
              {q.total > 0 && (
                <form action={sendQuote} className="mt-4">
                  <input type="hidden" name="quote_id" value={q.id} />
                  <button className="w-full rounded-xl bg-brand-700 py-2.5 font-semibold text-white hover:bg-brand-600">Send saved version</button>
                </form>
              )}
              <form action={deleteDraftQuote} className="mt-3">
                <input type="hidden" name="quote_id" value={q.id} />
                <button className="w-full text-sm font-semibold text-ink/45 hover:text-rose-600">Delete draft</button>
              </form>
            </section>
          </aside>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <QuoteDocument q={q} client={client} project={project} expired={expired} />
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <section className="space-y-3 rounded-3xl bg-white p-6 text-sm ring-1 ring-black/5">
              <p className="text-ink/60">
                Sent {formatDateTime(q.sent_at)}
                {q.responded_at && <><br />Answered {formatDateTime(q.responded_at)}</>}
              </p>
              {q.status === "sent" && (
                <form action={withdrawQuote}>
                  <input type="hidden" name="quote_id" value={q.id} />
                  <button className="w-full rounded-xl py-2.5 font-semibold text-ink/60 ring-1 ring-black/10 hover:text-rose-600">Withdraw</button>
                </form>
              )}
              {latest && q.status !== "accepted" && !hasDraft && (
                <form action={reviseQuote}>
                  <input type="hidden" name="quote_id" value={q.id} />
                  <button className="w-full rounded-xl bg-brand-700 py-2.5 font-semibold text-white hover:bg-brand-600">Revise (new version)</button>
                </form>
              )}
              <a href={`/print/quote/${q.id}`} target="_blank" className="block w-full rounded-xl py-2.5 text-center font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50">
                Print / PDF
              </a>
            </section>
            {versions.length > 1 && (
              <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
                <h2 className="mb-3 font-display text-base font-semibold text-brand-900">Versions</h2>
                <ul className="space-y-2 text-sm">
                  {versions.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-2">
                      <Link href={`/admin/quotes/${v.id}`} className={`font-medium ${v.id === q.id ? "text-brand-900" : "text-brand-700 hover:underline"}`}>
                        v{v.version} · {naira(v.total)}
                      </Link>
                      <QuoteStatusBadge status={v.status} expired={isQuoteExpired(v)} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
