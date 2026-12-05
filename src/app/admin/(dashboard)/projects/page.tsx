import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { isManager, users } from "@/lib/users";
import { PROJECT_STATUSES, PROJECT_STATUS_LABELS, milestones, progressOf, projectsFor, unreadCounts } from "@/lib/projects";
import { formatDateTime } from "@/lib/format";
import { ProgressBar, ProjectStatusBadge } from "@/components/StatusBadge";
import { SetupError } from "@/components/SetupError";

function param(v: string | string[] | undefined) {
  return typeof v === "string" ? v : "";
}

export default async function ProjectsPage({ searchParams }: PageProps<"/admin/projects">) {
  const me = await requireStaff();
  const sp = await searchParams;
  const status = param(sp.status);
  const q = param(sp.q).toLowerCase();
  const showArchived = param(sp.archived) === "1";

  let all, clients, ms, unread;
  try {
    all = await projectsFor(me);
    [clients, ms, unread] = await Promise.all([
      users.findIn("id", [...new Set(all.map((p) => p.client_id))]),
      milestones.findIn("project_id", all.map((p) => p.id)),
      unreadCounts(me, all.map((p) => p.id)),
    ]);
  } catch (e) {
    return <SetupError error={e} />;
  }
  const clientName = (id: string) => clients.find((c) => c.id === id)?.company || clients.find((c) => c.id === id)?.name || "—";
  const list = all
    .filter((p) => (showArchived ? p.archived : !p.archived))
    .filter((p) => !status || p.status === status)
    .filter((p) => !q || [p.title, p.reference, clientName(p.client_id)].some((v) => v.toLowerCase().includes(q)));

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Projects</h1>
          <p className="mt-1 text-ink/60">{isManager(me) ? "All client projects." : "Projects you're assigned to."}</p>
        </div>
        {isManager(me) && (
          <Link href="/admin/projects/new" className="w-fit rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">+ New project</Link>
        )}
      </div>

      <form className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5 sm:flex-row">
        <input name="q" defaultValue={q} placeholder="Search title, client or reference…" className="min-w-0 flex-1 rounded-xl border-0 bg-slate-50 px-4 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600" />
        <select name="status" defaultValue={status} className="rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-inset ring-black/10">
          <option value="">All statuses</option>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{PROJECT_STATUS_LABELS[s]}</option>)}
        </select>
        <label className="flex items-center gap-2 px-2 text-sm text-ink/65">
          <input type="checkbox" name="archived" value="1" defaultChecked={showArchived} className="accent-brand-700" /> Archived
        </label>
        <button className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white">Filter</button>
      </form>

      {list.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-black/5">
          <p className="font-display text-lg font-semibold text-brand-900">No projects here</p>
          <p className="mt-1 text-sm text-ink/55">{isManager(me) ? "Create one from a lead or a client page." : "Projects assigned to you will appear here."}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <Link key={p.id} href={`/admin/projects/${p.id}`} className="group flex flex-col rounded-2xl bg-white p-5 ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-900/5">
              <div className="flex items-start justify-between gap-3">
                <ProjectStatusBadge status={p.status} label={PROJECT_STATUS_LABELS[p.status]} />
                {unread[p.id] ? (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">{unread[p.id]} new</span>
                ) : null}
              </div>
              <h2 className="mt-3 font-display text-lg font-semibold text-brand-900 group-hover:text-brand-600">{p.title}</h2>
              <p className="text-sm text-ink/55">{clientName(p.client_id)}</p>
              <div className="mt-auto pt-5">
                <ProgressBar value={progressOf(ms.filter((m) => m.project_id === p.id))} />
                <p className="mt-2 flex justify-between text-xs text-ink/45">
                  <span className="font-mono">{p.reference}</span>
                  <span>{p.due_date ? `Due ${formatDateTime(`${p.due_date}T12:00:00Z`, false)}` : `Updated ${formatDateTime(p.updated_at, false)}`}</span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
