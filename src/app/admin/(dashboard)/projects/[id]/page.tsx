import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { isManager, isStaff, users } from "@/lib/users";
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  clientStatusLabel,
  events,
  getProjectFor,
  markRead,
  members,
  milestones,
  progressOf,
  visibleMessages,
} from "@/lib/projects";
import { services as serviceList, getService } from "@/lib/site";
import { formatDateTime } from "@/lib/format";
import {
  addMember,
  addMilestone,
  deleteMilestone,
  removeMember,
  setProjectStatus,
  toggleArchive,
  toggleMilestone,
} from "@/lib/portal-actions";
import { ProgressBar, ProjectStatusBadge } from "@/components/StatusBadge";
import { MessageList } from "@/components/Messages";
import { MessageComposer } from "@/components/MessageComposer";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ProjectDetailsForm } from "@/components/ProjectForms";

export default async function AdminProjectPage({ params, searchParams }: PageProps<"/admin/projects/[id]">) {
  const me = await requireStaff();
  const { id } = await params;
  const { thread } = await searchParams;
  const internal = thread === "internal";

  const project = await getProjectFor(me, id);
  if (!project) notFound();

  const [client, ms, team, msgs, log, everyone] = await Promise.all([
    users.get(project.client_id),
    milestones.find({ project_id: project.id }, { order: "position" }),
    members.find({ project_id: project.id }),
    visibleMessages(me, project.id),
    events.find({ project_id: project.id }, { order: "created_at", desc: true, limit: 30 }),
    users.find({}, { order: "name" }),
  ]);
  await markRead(me.id, project.id);

  const manager = isManager(me);
  const teamUsers = everyone.filter((u) => team.some((t) => t.user_id === u.id));
  const addable = everyone.filter((u) => isStaff(u) && u.status === "active" && !team.some((t) => t.user_id === u.id));
  const shown = msgs.filter((m) => m.internal === internal);
  const internalCount = msgs.filter((m) => m.internal).length;
  const clientCount = msgs.length - internalCount;

  return (
    <div className="space-y-6">
      <AutoRefresh />
      <Link href="/admin/projects" className="text-sm font-medium text-ink/55 hover:text-brand-700">← Projects</Link>

      {/* Header */}
      <div className="rounded-3xl bg-white p-6 ring-1 ring-black/5 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">{project.title}</h1>
              <ProjectStatusBadge status={project.status} label={PROJECT_STATUS_LABELS[project.status]} />
              {project.archived && <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Archived</span>}
            </div>
            <p className="mt-1.5 text-ink/60">
              {client && (manager ? <Link href={`/admin/clients/${client.id}`} className="font-medium text-brand-700 hover:underline">{client.name}{client.company ? ` — ${client.company}` : ""}</Link> : client.company || client.name)}
              {project.services.length > 0 && <> · {project.services.map((s) => getService(s)?.name ?? s).join(", ")}</>}
            </p>
            <p className="mt-1 font-mono text-xs text-ink/45">
              {project.reference}
              {project.start_date && ` · starts ${formatDateTime(`${project.start_date}T12:00:00Z`, false)}`}
              {project.due_date && ` · due ${formatDateTime(`${project.due_date}T12:00:00Z`, false)}`}
            </p>
            <p className="mt-2 text-xs text-ink/45">
              Client sees status as <b>&ldquo;{clientStatusLabel(project.status)}&rdquo;</b>
            </p>
          </div>
          <div className="w-full lg:w-72">
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-ink/45">Progress</p>
            <ProgressBar value={progressOf(ms)} />
          </div>
        </div>
        {project.description && <p className="mt-6 whitespace-pre-line border-t border-black/5 pt-5 text-[15px] leading-relaxed text-ink/75 [overflow-wrap:anywhere]">{project.description}</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* Messages */}
          <section className="rounded-3xl bg-white ring-1 ring-black/5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-6 py-3">
              <h2 className="font-display text-lg font-semibold text-brand-900">Messages</h2>
              <div className="flex rounded-xl bg-slate-100 p-1 text-sm font-medium">
                <Link href={`/admin/projects/${project.id}`} scroll={false} className={`rounded-lg px-3 py-1.5 ${!internal ? "bg-white text-brand-700 shadow-sm" : "text-ink/55"}`}>
                  Client conversation ({clientCount})
                </Link>
                <Link href={`/admin/projects/${project.id}?thread=internal`} scroll={false} className={`rounded-lg px-3 py-1.5 ${internal ? "bg-white text-amber-700 shadow-sm" : "text-ink/55"}`}>
                  Internal team ({internalCount})
                </Link>
              </div>
            </div>
            {internal && (
              <p className="border-b border-amber-100 bg-amber-50 px-6 py-2 text-xs font-medium text-amber-800">
                Internal discussion — never visible to the client.
              </p>
            )}
            <div className="max-h-[32rem] overflow-y-auto px-6 py-6">
              <MessageList
                items={shown}
                viewerId={me.id}
                emptyText={internal ? "No internal notes yet." : "No messages with the client yet. Say hello!"}
              />
            </div>
            <div className="border-t border-black/5 px-6 py-4">
              <MessageComposer
                projectId={project.id}
                internal={internal}
                placeholder={internal ? "Note for the team only… (Ctrl+Enter to send)" : `Message ${client?.name.split(" ")[0] ?? "the client"}… (Ctrl+Enter to send)`}
              />
            </div>
          </section>

          {/* Milestones */}
          <section className="rounded-3xl bg-white ring-1 ring-black/5">
            <h2 className="border-b border-black/5 px-6 py-4 font-display text-lg font-semibold text-brand-900">Milestones</h2>
            <ul className="divide-y divide-black/5">
              {ms.length === 0 && <li className="px-6 py-6 text-sm text-ink/45">No milestones yet. The client sees these as their progress timeline.</li>}
              {ms.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-6 py-3">
                  <form action={toggleMilestone}>
                    <input type="hidden" name="project_id" value={project.id} />
                    <input type="hidden" name="milestone_id" value={m.id} />
                    <button
                      aria-label={m.done ? "Mark as not done" : "Mark as done"}
                      className={`grid size-6 place-items-center rounded-full text-xs ring-1 transition ${m.done ? "bg-emerald-500 text-white ring-emerald-500" : "ring-black/20 hover:ring-brand-600"}`}
                    >
                      {m.done && "✓"}
                    </button>
                  </form>
                  <span className={`flex-1 text-sm ${m.done ? "text-ink/45 line-through" : "text-ink"}`}>{m.title}</span>
                  {m.due_date && <span className="text-xs text-ink/45">{formatDateTime(`${m.due_date}T12:00:00Z`, false)}</span>}
                  {manager && (
                    <form action={deleteMilestone}>
                      <input type="hidden" name="project_id" value={project.id} />
                      <input type="hidden" name="milestone_id" value={m.id} />
                      <button aria-label="Delete milestone" className="px-1 text-ink/30 hover:text-rose-600">×</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
            <form action={addMilestone} className="flex flex-col gap-2 border-t border-black/5 px-6 py-4 sm:flex-row">
              <input type="hidden" name="project_id" value={project.id} />
              <input name="title" required placeholder="New milestone…" className="min-w-0 flex-1 rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600" />
              <input type="date" name="due_date" className="rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-inset ring-black/10" />
              <button className="rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">Add</button>
            </form>
          </section>

          <section className="rounded-2xl border border-dashed border-black/10 p-5 text-sm text-ink/50">
            Quotations, invoices & payments (Phase 3) and file uploads, watermarked previews & release (Phase 4) will live on this page.
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-4 font-display text-base font-semibold text-brand-900">Status</h2>
            <form action={setProjectStatus} className="space-y-3">
              <input type="hidden" name="project_id" value={project.id} />
              <select name="status" defaultValue={project.status} className="block w-full rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-inset ring-black/10">
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{PROJECT_STATUS_LABELS[s]}</option>)}
              </select>
              <button className="w-full rounded-xl bg-brand-700 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">Update status</button>
            </form>
          </section>

          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-3 font-display text-base font-semibold text-brand-900">Team</h2>
            <ul className="space-y-2">
              {teamUsers.length === 0 && <li className="text-sm text-ink/45">Nobody assigned yet.</li>}
              {teamUsers.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2">
                    <span className="grid size-7 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{u.name.slice(0, 1)}</span>
                    {u.name}
                  </span>
                  {manager && (
                    <form action={removeMember}>
                      <input type="hidden" name="project_id" value={project.id} />
                      <input type="hidden" name="user_id" value={u.id} />
                      <button className="text-xs text-ink/40 hover:text-rose-600">Remove</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
            {manager && addable.length > 0 && (
              <form action={addMember} className="mt-4 flex gap-2">
                <input type="hidden" name="project_id" value={project.id} />
                <select name="user_id" className="min-w-0 flex-1 rounded-xl border-0 bg-slate-50 px-3 py-2 text-sm ring-1 ring-inset ring-black/10">
                  {addable.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
                <button className="rounded-xl px-3 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50">Add</button>
              </form>
            )}
          </section>

          {manager && (
            <details className="group rounded-3xl bg-white ring-1 ring-black/5">
              <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 font-display text-base font-semibold text-brand-900">
                Edit details <span className="text-ink/40 transition group-open:rotate-45">+</span>
              </summary>
              <div className="border-t border-black/5 px-6 py-5">
                <ProjectDetailsForm project={project} services={serviceList.map((s) => ({ id: s.id, label: s.name }))} />
              </div>
            </details>
          )}

          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-3 font-display text-base font-semibold text-brand-900">Activity</h2>
            <ol className="space-y-3 border-l border-black/10 pl-4">
              {log.map((e) => (
                <li key={e.id} className="relative text-sm">
                  <span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-brand-300" />
                  <p className="text-ink/80">{e.detail}</p>
                  <p className="text-xs text-ink/40">{e.actor_name} · {formatDateTime(e.created_at)}</p>
                </li>
              ))}
            </ol>
          </section>

          {manager && (
            <form action={toggleArchive}>
              <input type="hidden" name="project_id" value={project.id} />
              <button className="text-sm font-semibold text-ink/50 hover:text-rose-600">{project.archived ? "Restore project" : "Archive project"}</button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
