import Link from "next/link";
import { notFound } from "next/navigation";
import { requireManager } from "@/lib/auth";
import { users } from "@/lib/users";
import { PROJECT_STATUS_LABELS, milestones, progressOf, projects } from "@/lib/projects";
import { formatDateTime } from "@/lib/format";
import { setUserStatus } from "@/lib/portal-actions";
import { AccountBadge, ProgressBar, ProjectStatusBadge } from "@/components/StatusBadge";
import { ClientDetailsForm, IssueLinkButton } from "@/components/AccountForms";

export default async function ClientDetail({ params }: PageProps<"/admin/clients/[id]">) {
  await requireManager();
  const { id } = await params;
  const client = await users.get(id);
  if (!client || client.role !== "client") notFound();
  const list = await projects.find({ client_id: client.id }, { order: "updated_at", desc: true });
  const ms = await milestones.findIn("project_id", list.map((p) => p.id));

  return (
    <div className="space-y-6">
      <Link href="/admin/clients" className="text-sm font-medium text-ink/55 hover:text-brand-700">← All clients</Link>
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-6 ring-1 ring-black/5 sm:flex-row sm:items-center sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">{client.name}</h1>
            <AccountBadge status={client.status} />
          </div>
          <p className="mt-1 text-ink/60">{[client.company, client.email, client.phone].filter(Boolean).join(" · ")}</p>
          <p className="mt-1 text-xs text-ink/45">
            Client since {formatDateTime(client.created_at, false)} · last sign-in {client.last_login_at ? formatDateTime(client.last_login_at) : "never"}
          </p>
        </div>
        <Link href={`/admin/projects/new?client=${client.id}`} className="w-fit rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">+ New project</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-3xl bg-white ring-1 ring-black/5">
          <h2 className="border-b border-black/5 px-6 py-4 font-display text-lg font-semibold text-brand-900">Projects</h2>
          {list.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-ink/50">No projects yet.</p>
          ) : (
            <ul className="divide-y divide-black/5">
              {list.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/projects/${p.id}`} className="grid gap-2 px-6 py-4 hover:bg-brand-50/40 sm:grid-cols-[1fr_auto_160px] sm:items-center sm:gap-6">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{p.title}</p>
                      <p className="font-mono text-xs text-ink/45">{p.reference}{p.archived ? " · archived" : ""}</p>
                    </div>
                    <ProjectStatusBadge status={p.status} label={PROJECT_STATUS_LABELS[p.status]} />
                    <ProgressBar value={progressOf(ms.filter((m) => m.project_id === p.id))} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-6">
          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-4 font-display text-base font-semibold text-brand-900">Details</h2>
            <ClientDetailsForm user={client} />
          </section>
          <section className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="font-display text-base font-semibold text-brand-900">Portal access</h2>
            <p className="text-sm text-ink/55">
              {client.status === "invited"
                ? "The client hasn't set a password yet. Send them a fresh invite link if needed."
                : "If the client forgot their password, create a reset link and send it to them."}
            </p>
            {client.status !== "disabled" && (
              <IssueLinkButton userId={client.id} label={client.status === "invited" ? "New invite link" : "Password reset link"} name={client.name} email={client.email} phone={client.phone} />
            )}
            <form action={setUserStatus}>
              <input type="hidden" name="user_id" value={client.id} />
              <input type="hidden" name="action" value={client.status === "disabled" ? "enable" : "disable"} />
              <button className="text-sm font-semibold text-rose-600 hover:text-rose-500">
                {client.status === "disabled" ? "Re-enable account" : "Disable account"}
              </button>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
}
