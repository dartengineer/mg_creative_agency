import Link from "next/link";
import { deliverables, tasks, versions, DELIVERABLE_STATUS_LABELS } from "@/lib/delivery";
import { departments, getDepartment } from "@/lib/internship";
import { announcementsFor } from "@/lib/ops";
import { deleteAnnouncement } from "@/lib/ops-actions";
import { PROJECT_STATUS_LABELS, projectsFor } from "@/lib/projects";
import { isLead, isManager, ROLE_LABELS, users, type SafeUser } from "@/lib/users";
import { formatDateTime, isoDay } from "@/lib/format";
import { TaskRow } from "@/components/delivery/ProjectDelivery";
import { AnnouncementForm } from "./OpsForms";

const card = "rounded-3xl bg-white ring-1 ring-black/5";
const h2 = "font-display text-lg font-semibold text-brand-900";

/** Internal announcements panel — used on both the manager overview and the team workspace. */
export async function Announcements({ me }: { me: SafeUser }) {
  const list = await announcementsFor(me, 12);
  const manager = isManager(me);
  const canPost = manager || (isLead(me) && Boolean(me.department));
  const depts = departments.map((d) => ({ id: d.id, name: d.name }));
  return (
    <section className={card} id="announcements">
      <h2 className={`border-b border-black/5 px-6 py-4 ${h2}`}>Announcements</h2>
      {canPost && (
        <div className="border-b border-black/5 px-6 py-4">
          <AnnouncementForm departments={depts} fixedDepartment={manager ? undefined : getDepartment(me.department)?.name} canPin={manager} />
        </div>
      )}
      {list.length === 0 ? (
        <p className="px-6 py-8 text-center text-sm text-ink/45">No announcements yet.</p>
      ) : (
        <ul className="divide-y divide-black/5">
          {list.map((a) => (
            <li key={a.id} className="px-6 py-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{a.pinned && <span aria-label="Pinned">📌 </span>}{a.title}</p>
                  <p className="text-xs text-ink/45">
                    {a.department ? getDepartment(a.department)?.name ?? a.department : "Whole team"} · {a.author} · {formatDateTime(a.created_at)}
                  </p>
                </div>
                {(manager || a.author_id === me.id) && (
                  <form action={deleteAnnouncement}>
                    <input type="hidden" name="id" value={a.id} />
                    <button aria-label={`Delete announcement ${a.title}`} className="px-1 text-ink/30 hover:text-rose-600">×</button>
                  </form>
                )}
              </div>
              {a.body && <p className="mt-2 whitespace-pre-line text-sm text-ink/70">{a.body}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Home for Staff / Interns and Department Leads (brief §12 team workspace). */
export async function Workspace({ me }: { me: SafeUser }) {
  const lead = isLead(me);
  const projs = (await projectsFor(me)).filter((p) => !p.archived);
  const ids = projs.map((p) => p.id);
  const [ts, ds, vs, people] = await Promise.all([
    tasks.findIn("project_id", ids),
    deliverables.findIn("project_id", ids),
    versions.findIn("project_id", ids, { order: "created_at", desc: true }),
    users.find({}),
  ]);
  const today = isoDay();
  const weekAhead = isoDay(7);
  const projectName = new Map(projs.map((p) => [p.id, p.title]));
  const name = new Map(people.map((u) => [u.id, u.name]));

  const mine = ts.filter((t) => t.assignee_id === me.id && t.status !== "done").sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"));
  const overdue = mine.filter((t) => t.due_date && t.due_date < today);
  const dueSoon = mine.filter((t) => t.due_date && t.due_date >= today && t.due_date <= weekAhead);

  // What needs this person: leads review submitted work; everyone sees work sent back to them.
  const current = (dId: string) => {
    const d = ds.find((x) => x.id === dId);
    return d ? vs.find((v) => v.deliverable_id === d.id && v.version === d.current_version) : undefined;
  };
  const attention = ds
    .filter((d) => d.status !== "released")
    .map((d) => ({ d, v: current(d.id) }))
    .filter(({ d, v }) =>
      (lead && v?.review_status === "submitted") ||
      (v?.uploaded_by_id === me.id && (v.review_status === "returned" || d.status === "changes_requested")),
    );

  const stats = [
    { label: "My open tasks", value: mine.length, tone: "text-brand-900", href: "/admin/tasks" },
    { label: "Overdue", value: overdue.length, tone: overdue.length ? "text-rose-600" : "text-brand-900", href: "/admin/tasks?view=overdue" },
    { label: "Due in 7 days", value: dueSoon.length, tone: "text-amber-600", href: "/admin/tasks" },
    { label: lead ? "Waiting for your review" : "Sent back to you", value: attention.length, tone: attention.length ? "text-violet-600" : "text-brand-900", href: "#attention" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Hi, {me.name.split(" ")[0]}</h1>
        <p className="mt-1 text-ink/60">
          {ROLE_LABELS[me.role]}
          {me.department && <> · {getDepartment(me.department)?.name}</>} · {projs.length} project{projs.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-2xl bg-white p-5 ring-1 ring-black/5 transition hover:ring-brand-300">
            <p className="text-xs font-medium uppercase tracking-wider text-ink/45">{s.label}</p>
            <p className={`mt-2 font-display text-3xl font-bold ${s.tone}`}>{s.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className={card} id="attention">
            <h2 className={`border-b border-black/5 px-6 py-4 ${h2}`}>{lead ? "Needs your review" : "Needs your attention"}</h2>
            {attention.length === 0 ? (
              <p className="px-6 py-8 text-center text-sm text-ink/45">You&apos;re all caught up.</p>
            ) : (
              <ul className="divide-y divide-black/5">
                {attention.map(({ d, v }) => (
                  <li key={d.id}>
                    <Link href={`/admin/projects/${d.project_id}#deliverables`} className="block px-6 py-3 hover:bg-brand-50/40">
                      <p className="font-medium text-ink">{d.title} <span className="text-xs font-normal text-ink/45">v{v?.version}</span></p>
                      <p className="text-xs text-ink/55">
                        {projectName.get(d.project_id)} · {v?.review_status === "submitted" ? `uploaded by ${v.uploaded_by}` : DELIVERABLE_STATUS_LABELS[d.status]}
                        {v?.review_status === "returned" && v.review_note && <> · “{v.review_note}”</>}
                        {d.status === "changes_requested" && v?.client_feedback && <> · client: “{v.client_feedback}”</>}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={card}>
            <div className="flex items-center justify-between border-b border-black/5 px-6 py-4">
              <h2 className={h2}>My tasks</h2>
              <Link href="/admin/tasks" className="text-sm font-semibold text-brand-700 hover:underline">All tasks →</Link>
            </div>
            <ul className="divide-y divide-black/5">
              {mine.length === 0 && <li className="px-6 py-8 text-center text-sm text-ink/45">No open tasks. 🎉</li>}
              {mine.slice(0, 8).map((t) => (
                <TaskRow key={t.id} t={t} me={me} lead={lead} assignee={t.assignee_id ? name.get(t.assignee_id) : undefined} project={projectName.get(t.project_id)} />
              ))}
            </ul>
          </section>

          <section className={card}>
            <h2 className={`border-b border-black/5 px-6 py-4 ${h2}`}>My projects</h2>
            <ul className="divide-y divide-black/5">
              {projs.length === 0 && <li className="px-6 py-8 text-center text-sm text-ink/45">You haven&apos;t been added to a project yet.</li>}
              {projs.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/projects/${p.id}`} className="flex flex-wrap items-center gap-3 px-6 py-3 hover:bg-brand-50/40">
                    <span className="min-w-0 flex-1 truncate font-medium text-ink">{p.title}</span>
                    <span className="text-xs text-ink/55">{PROJECT_STATUS_LABELS[p.status]}</span>
                    {p.due_date && <span className={`text-xs ${p.due_date < today ? "font-semibold text-rose-600" : "text-ink/45"}`}>due {formatDateTime(`${p.due_date}T12:00:00Z`, false)}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="lg:self-start">
          <Announcements me={me} />
        </div>
      </div>
    </div>
  );
}
