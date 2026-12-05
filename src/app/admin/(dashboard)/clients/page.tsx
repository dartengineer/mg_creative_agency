import Link from "next/link";
import { requireManager } from "@/lib/auth";
import { users } from "@/lib/users";
import { projects } from "@/lib/projects";
import { formatDateTime } from "@/lib/format";
import { AccountBadge } from "@/components/StatusBadge";
import { NewClientForm } from "@/components/AccountForms";
import { SetupError } from "@/components/SetupError";

export default async function ClientsPage({ searchParams }: PageProps<"/admin/clients">) {
  await requireManager();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().toLowerCase() : "";
  let list, all;
  try {
    [list, all] = await Promise.all([users.find({ role: "client" }, { order: "created_at", desc: true }), projects.find()]);
  } catch (e) {
    return <SetupError error={e} />;
  }
  const filtered = query
    ? list.filter((u) => [u.name, u.email, u.company, u.phone].some((v) => v.toLowerCase().includes(query)))
    : list;
  const count = (id: string) => all.filter((p) => p.client_id === id && !p.archived).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Clients</h1>
        <p className="mt-1 text-ink/60">Client accounts for the client portal. Each client sees only their own projects.</p>
      </div>

      <details className="group rounded-2xl bg-white ring-1 ring-black/5" open={list.length === 0}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-4 font-display font-semibold text-brand-900">
          + New client account
          <span className="text-ink/40 transition group-open:rotate-45">+</span>
        </summary>
        <div className="border-t border-black/5 px-6 py-5">
          <p className="mb-4 text-sm text-ink/55">
            You&apos;ll get a secure link to send to the client (WhatsApp or email) so they can set their password.
          </p>
          <NewClientForm />
        </div>
      </details>

      <form className="flex gap-2">
        <input name="q" defaultValue={query} placeholder="Search clients…" className="min-w-0 flex-1 rounded-xl border-0 bg-white px-4 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:outline-none focus:ring-2 focus:ring-brand-600" />
        <button className="rounded-xl bg-brand-700 px-5 text-sm font-semibold text-white">Search</button>
      </form>

      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
        {filtered.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-ink/50">{list.length ? "No clients match." : "No clients yet."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-slate-50/70 text-xs uppercase tracking-wider text-ink/45">
                <tr>
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="hidden px-5 py-3 font-medium md:table-cell">Email</th>
                  <th className="px-5 py-3 font-medium">Projects</th>
                  <th className="px-5 py-3 font-medium">Account</th>
                  <th className="hidden px-5 py-3 font-medium sm:table-cell">Last sign-in</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {filtered.map((u) => (
                  <tr key={u.id} className="group relative hover:bg-brand-50/40">
                    <td className="px-5 py-4">
                      <Link href={`/admin/clients/${u.id}`} className="font-semibold text-ink after:absolute after:inset-0 group-hover:text-brand-700">{u.name}</Link>
                      {u.company && <p className="text-xs text-ink/50">{u.company}</p>}
                    </td>
                    <td className="hidden px-5 py-4 text-ink/65 md:table-cell">{u.email}</td>
                    <td className="px-5 py-4 text-ink/70">{count(u.id)}</td>
                    <td className="px-5 py-4"><AccountBadge status={u.status} /></td>
                    <td className="hidden px-5 py-4 text-ink/55 sm:table-cell">{u.last_login_at ? formatDateTime(u.last_login_at, false) : "Never"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
