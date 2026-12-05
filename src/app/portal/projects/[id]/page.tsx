import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { clientStatusLabel, getProjectFor, markRead, milestones, progressOf, visibleMessages } from "@/lib/projects";
import { getService } from "@/lib/site";
import { formatDateTime } from "@/lib/format";
import { InvoiceStatusBadge, ProgressBar, ProjectStatusBadge, QuoteStatusBadge } from "@/components/StatusBadge";
import { billingForProject, isQuoteExpired, outstanding } from "@/lib/billing";
import { naira } from "@/lib/money";
import { MessageList } from "@/components/Messages";
import { MessageComposer } from "@/components/MessageComposer";
import { AutoRefresh } from "@/components/AutoRefresh";

export default async function PortalProject({ params }: PageProps<"/portal/projects/[id]">) {
  const me = await requireUser(["client"]);
  const { id } = await params;
  // getProjectFor enforces that clients only ever load their own projects.
  const project = await getProjectFor(me, id);
  if (!project) notFound();
  const [ms, msgs, fin] = await Promise.all([
    milestones.find({ project_id: project.id }, { order: "position" }),
    visibleMessages(me, project.id),
    billingForProject(project.id, true),
  ]);
  await markRead(me.id, project.id);
  const nextIndex = ms.findIndex((m) => !m.done);

  return (
    <div className="space-y-6">
      <AutoRefresh />
      <Link href="/portal" className="text-sm font-medium text-ink/55 hover:text-brand-700">← My projects</Link>

      <div className="overflow-hidden rounded-3xl bg-brand-800 text-white">
        <div className="bg-grid p-6 sm:p-10">
          <ProjectStatusBadge status={project.status} label={clientStatusLabel(project.status)} />
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">{project.title}</h1>
          <p className="mt-2 text-white/65">{project.services.map((s) => getService(s)?.name ?? s).join(" · ")}</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-white/45">Reference</p>
              <p className="mt-1 font-mono font-medium">{project.reference}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-white/45">Due</p>
              <p className="mt-1 font-medium">{project.due_date ? formatDateTime(`${project.due_date}T12:00:00Z`, false) : "To be confirmed"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-white/45">Progress</p>
              <div className="mt-2 [&_div.bg-slate-100]:bg-white/15 [&_span]:text-white/80"><ProgressBar value={progressOf(ms)} /></div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-3xl bg-white ring-1 ring-black/5">
          <div className="border-b border-black/5 px-6 py-4">
            <h2 className="font-display text-lg font-semibold text-brand-900">Messages</h2>
            <p className="text-xs text-ink/45">Talk to the MG team about this project. We usually reply within one working day.</p>
          </div>
          <div className="max-h-[34rem] overflow-y-auto px-6 py-6">
            <MessageList items={msgs} viewerId={me.id} emptyText="No messages yet. Ask a question or share an update below." />
          </div>
          <div className="border-t border-black/5 px-6 py-4">
            <MessageComposer projectId={project.id} placeholder="Write a message… (Ctrl+Enter to send)" />
          </div>
        </section>

        <aside className="space-y-6">
          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-4 font-display text-base font-semibold text-brand-900">Timeline</h2>
            {ms.length === 0 ? (
              <p className="text-sm text-ink/45">Milestones will appear here once your project is scheduled.</p>
            ) : (
              <ol className="relative space-y-5 border-l-2 border-slate-100 pl-6">
                {ms.map((m, i) => (
                  <li key={m.id} className="relative">
                    <span
                      className={`absolute -left-[33px] top-0 grid size-5 place-items-center rounded-full text-[10px] font-bold ring-4 ring-white ${
                        m.done ? "bg-emerald-500 text-white" : i === nextIndex ? "bg-sun-400 text-brand-950" : "bg-slate-200 text-ink/40"
                      }`}
                    >
                      {m.done ? "✓" : i + 1}
                    </span>
                    <p className={`text-sm font-medium ${m.done ? "text-ink/50" : i === nextIndex ? "text-brand-900" : "text-ink/70"}`}>{m.title}</p>
                    <p className="text-xs text-ink/40">
                      {m.done ? "Done" : i === nextIndex ? "In progress" : "Upcoming"}
                      {m.due_date && ` · ${formatDateTime(`${m.due_date}T12:00:00Z`, false)}`}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {project.description && (
            <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
              <h2 className="mb-2 font-display text-base font-semibold text-brand-900">Project brief</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink/70 [overflow-wrap:anywhere]">{project.description}</p>
            </section>
          )}

          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-3 font-display text-base font-semibold text-brand-900">Payments & invoices</h2>
            {fin.quotes.length === 0 && fin.invoices.length === 0 ? (
              <p className="text-sm text-ink/45">Your quotation and invoices will appear here.</p>
            ) : (
              <div className="space-y-4">
                {fin.summary.contract !== null && (
                  <dl className="grid grid-cols-3 gap-2 text-center">
                    {[
                      ["Total", fin.summary.contract],
                      ["Paid", fin.summary.paid],
                      ["Due now", fin.summary.outstanding],
                    ].map(([k, v]) => (
                      <div key={k as string} className="rounded-xl bg-slate-50 px-2 py-2.5">
                        <dt className="text-[11px] uppercase tracking-wider text-ink/45">{k}</dt>
                        <dd className="mt-0.5 text-sm font-bold text-brand-900">{naira(v as number)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <ul className="space-y-2">
                  {fin.quotes
                    .filter((q) => q.status === "sent" || q.status === "accepted" || q.status === "declined")
                    .map((q) => {
                      const expired = isQuoteExpired(q);
                      const act = q.status === "sent" && !expired;
                      return (
                        <li key={q.id}>
                          <Link href={`/portal/quotes/${q.id}`} className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm ring-1 ${act ? "bg-sun-300/25 ring-sun-400" : "bg-slate-50 ring-black/5"} hover:ring-brand-300`}>
                            <span className="min-w-0">
                              <span className="block font-medium text-ink">Quotation {q.reference}</span>
                              <span className="text-xs text-ink/55">{naira(q.total)}</span>
                            </span>
                            {act ? <span className="shrink-0 font-semibold text-brand-700">Review →</span> : <QuoteStatusBadge status={q.status} expired={expired} />}
                          </Link>
                        </li>
                      );
                    })}
                  {fin.invoices
                    .filter((i) => i.status !== "void")
                    .map((i) => {
                      const due = outstanding(i);
                      return (
                        <li key={i.id}>
                          <Link href={`/portal/invoices/${i.id}`} className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm ring-1 ${due ? "bg-brand-50 ring-brand-200" : "bg-slate-50 ring-black/5"} hover:ring-brand-300`}>
                            <span className="min-w-0">
                              <span className="block font-medium text-ink">{i.title}</span>
                              <span className="text-xs text-ink/55">{i.reference} · {naira(i.amount)}</span>
                            </span>
                            {due ? <span className="shrink-0 font-semibold text-brand-700">Pay {naira(due)} →</span> : <InvoiceStatusBadge status={i.status} />}
                          </Link>
                        </li>
                      );
                    })}
                </ul>
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-dashed border-black/10 p-6">
            <h2 className="font-display text-base font-semibold text-brand-900">Deliverables</h2>
            <p className="mt-1 text-sm text-ink/55">Previews and your final files will appear here.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
