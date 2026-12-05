import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { tasks } from "@/lib/delivery";
import { projectsFor } from "@/lib/projects";
import { isManager, users } from "@/lib/users";
import { isoDay } from "@/lib/format";
import { TaskRow } from "@/components/delivery/ProjectDelivery";

const VIEWS = [
  { id: "mine", label: "My tasks" },
  { id: "open", label: "All open" },
  { id: "overdue", label: "Overdue" },
  { id: "done", label: "Done" },
] as const;

export default async function TasksPage({ searchParams }: PageProps<"/admin/tasks">) {
  const me = await requireStaff();
  const manager = isManager(me);
  const { view: raw } = await searchParams;
  const views = manager ? VIEWS : VIEWS.filter((v) => v.id !== "open");
  const view = views.find((v) => v.id === raw)?.id ?? "mine";

  // Staff only ever see tasks on projects they're assigned to.
  const projs = await projectsFor(me);
  const projectName = new Map(projs.map((p) => [p.id, p.title]));
  const [all, people] = await Promise.all([tasks.findIn("project_id", projs.map((p) => p.id), { order: "due_date" }), users.find({})]);
  const name = new Map(people.map((u) => [u.id, u.name]));
  const today = isoDay();
  const visible = manager ? all : all.filter((t) => t.assignee_id === me.id);
  const list = visible
    .filter((t) =>
      view === "mine" ? t.assignee_id === me.id && t.status !== "done"
      : view === "open" ? t.status !== "done"
      : view === "overdue" ? t.status !== "done" && t.due_date && t.due_date < today
      : t.status === "done",
    )
    .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Tasks</h1>
        <p className="mt-1 text-ink/60">{manager ? "Work assigned across all projects." : "Work assigned to you."}</p>
      </div>
      <nav className="flex flex-wrap gap-2">
        {views.map((v) => (
          <Link key={v.id} href={`/admin/tasks?view=${v.id}`} className={`rounded-full px-4 py-2 text-sm font-medium ring-1 ${view === v.id ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-ink/70 ring-black/10"}`}>
            {v.label}
          </Link>
        ))}
      </nav>
      <section className="rounded-3xl bg-white ring-1 ring-black/5">
        <ul className="divide-y divide-black/5">
          {list.length === 0 && <li className="px-6 py-10 text-center text-sm text-ink/45">Nothing here. 🎉</li>}
          {list.map((t) => (
            <TaskRow key={t.id} t={t} me={me} assignee={t.assignee_id ? name.get(t.assignee_id) : undefined} project={projectName.get(t.project_id)} />
          ))}
        </ul>
      </section>
      <p className="text-xs text-ink/45">Open a project to add tasks, upload work and see the full brief.</p>
    </div>
  );
}
