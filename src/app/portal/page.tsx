import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { clientGroup, clientStatusLabel, milestones, progressOf, projectsFor, unreadCounts } from "@/lib/projects";
import { getService } from "@/lib/site";
import { formatDateTime } from "@/lib/format";
import { ProgressBar, ProjectStatusBadge } from "@/components/StatusBadge";
import { invoices, isQuoteExpired, outstanding, quotations } from "@/lib/billing";
import { naira } from "@/lib/money";

const TABS = [
  { id: "active", label: "Active" },
  { id: "feedback", label: "Awaiting your feedback" },
  { id: "completed", label: "Completed" },
  { id: "archived", label: "Archived" },
] as const;

export default async function PortalHome({ searchParams }: PageProps<"/portal">) {
  const me = await requireUser(["client"]);
  const { tab } = await searchParams;
  const all = await projectsFor(me);
  const [ms, unread, myQuotes, myInvoices] = await Promise.all([
    milestones.findIn("project_id", all.map((p) => p.id)),
    unreadCounts(me, all.map((p) => p.id)),
    quotations.find({ client_id: me.id, status: "sent" }),
    invoices.find({ client_id: me.id }),
  ]);
  const toReview = myQuotes.filter((q) => !isQuoteExpired(q));
  const toPay = myInvoices.filter((i) => outstanding(i) > 0);

  const counts = Object.fromEntries(TABS.map((t) => [t.id, all.filter((p) => clientGroup(p) === t.id).length]));
  const active = TABS.find((t) => t.id === tab)?.id ?? (counts.feedback ? "feedback" : "active");
  const list = all.filter((p) => clientGroup(p) === active);
  const totalUnread = Object.values(unread).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900 sm:text-4xl">Hello, {me.name.split(" ")[0]} 👋</h1>
        <p className="mt-2 text-ink/60">
          {all.length === 0
            ? "Your projects will appear here once we've set them up."
            : totalUnread
              ? `You have ${totalUnread} new message${totalUnread > 1 ? "s" : ""} from the team.`
              : "Here's where your projects stand."}
        </p>
      </div>

      {(toReview.length > 0 || toPay.length > 0) && (
        <ul className="space-y-2">
          {toReview.map((q) => (
            <li key={q.id}>
              <Link href={`/portal/quotes/${q.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun-300/25 px-5 py-4 ring-1 ring-sun-400 hover:bg-sun-300/40">
                <span className="text-sm text-ink"><b>New quotation</b> · {q.title} · {naira(q.total)}</span>
                <span className="text-sm font-semibold text-brand-700">Review & accept →</span>
              </Link>
            </li>
          ))}
          {toPay.map((i) => (
            <li key={i.id}>
              <Link href={`/portal/invoices/${i.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-50 px-5 py-4 ring-1 ring-brand-200 hover:bg-brand-100/60">
                <span className="text-sm text-ink"><b>Invoice {i.reference}</b> · {i.title}</span>
                <span className="text-sm font-semibold text-brand-700">Pay {naira(outstanding(i))} →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {all.length > 0 && (
        <nav className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={`/portal?tab=${t.id}`}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ring-1 transition ${
                active === t.id ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-ink/70 ring-black/10 hover:ring-black/25"
              }`}
            >
              {t.label} <span className={active === t.id ? "text-white/70" : "text-ink/40"}>{counts[t.id]}</span>
            </Link>
          ))}
        </nav>
      )}

      {all.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
          <p className="font-display text-xl font-semibold text-brand-900">No projects yet</p>
          <p className="mt-2 text-ink/60">Have something new in mind?</p>
          <Link href="/start-a-project" className="mt-6 inline-flex rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white">Start a project</Link>
        </div>
      ) : list.length === 0 ? (
        <p className="rounded-3xl bg-white p-10 text-center text-ink/55 ring-1 ring-black/5">Nothing here right now.</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {list.map((p) => {
            const pms = ms.filter((m) => m.project_id === p.id).sort((a, b) => a.position - b.position);
            const next = pms.find((m) => !m.done);
            return (
              <Link key={p.id} href={`/portal/projects/${p.id}`} className="group flex flex-col rounded-3xl bg-white p-6 ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-900/5">
                <div className="flex items-start justify-between gap-3">
                  <ProjectStatusBadge status={p.status} label={clientStatusLabel(p.status)} />
                  {unread[p.id] ? <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">{unread[p.id]} new message{unread[p.id] > 1 ? "s" : ""}</span> : null}
                </div>
                <h2 className="mt-4 font-display text-xl font-semibold text-brand-900 group-hover:text-brand-600">{p.title}</h2>
                <p className="mt-1 text-sm text-ink/55">{p.services.map((s) => getService(s)?.name ?? s).join(" · ")}</p>
                <div className="mt-auto pt-6">
                  <ProgressBar value={progressOf(pms)} />
                  <p className="mt-2 text-xs text-ink/50">
                    {next ? <>Next: <span className="font-medium text-ink/75">{next.title}</span></> : pms.length ? "All milestones complete" : " "}
                    {p.due_date && <span className="float-right">Due {formatDateTime(`${p.due_date}T12:00:00Z`, false)}</span>}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
