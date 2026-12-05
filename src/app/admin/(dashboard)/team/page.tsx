import { requireSuperAdmin } from "@/lib/auth";
import { ROLE_LABELS, STAFF_ROLES, isStaff, users } from "@/lib/users";
import { formatDateTime } from "@/lib/format";
import { changeRole, setUserStatus } from "@/lib/portal-actions";
import { AccountBadge } from "@/components/StatusBadge";
import { InviteStaffForm, IssueLinkButton } from "@/components/AccountForms";
import { departments, getDepartment } from "@/lib/internship";

export default async function TeamPage() {
  const me = await requireSuperAdmin();
  const team = (await users.find({}, { order: "created_at" })).filter(isStaff);
  const depts = departments.map((d) => ({ id: d.id, name: d.name }));
  const deptSelect = (value: string | null | undefined) => (
    <select name="department" defaultValue={value ?? ""} aria-label="Department" className="rounded-xl border-0 bg-slate-50 px-3 py-2 text-sm ring-1 ring-inset ring-black/10">
      <option value="">No department</option>
      {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
    </select>
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Team</h1>
        <p className="mt-1 text-ink/60">Staff accounts and what they can access.</p>
      </div>

      <section className="rounded-2xl bg-white p-6 ring-1 ring-black/5">
        <h2 className="mb-4 font-display font-semibold text-brand-900">Invite a team member</h2>
        <InviteStaffForm departments={depts} />
      </section>

      <div className="grid gap-3 text-sm text-ink/65 md:grid-cols-2 xl:grid-cols-4">
        <p className="rounded-2xl bg-white p-4 ring-1 ring-black/5"><b className="text-ink">Super Administrator</b> — everything, including team accounts and roles.</p>
        <p className="rounded-2xl bg-white p-4 ring-1 ring-black/5"><b className="text-ink">Management / Admin</b> — leads, clients, all projects and recruitment.</p>
        <p className="rounded-2xl bg-white p-4 ring-1 ring-black/5"><b className="text-ink">Department Lead</b> — projects they&apos;re on: assign tasks, review work before it goes to the client, post department announcements. No finance or release.</p>
        <p className="rounded-2xl bg-white p-4 ring-1 ring-black/5"><b className="text-ink">Staff / Intern</b> — only projects they&apos;re assigned to. No leads, finance or recruitment.</p>
      </div>

      <ul className="space-y-3">
        {team.map((u) => (
          <li key={u.id} className="rounded-2xl bg-white p-5 ring-1 ring-black/5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                  {u.name} {u.id === me.id && <span className="text-xs font-normal text-ink/45">(you)</span>}
                  <AccountBadge status={u.status} />
                </p>
                <p className="text-sm text-ink/55">{u.email}</p>
                {u.department && <p className="mt-1 text-xs font-medium text-brand-700">{getDepartment(u.department)?.name}</p>}
                <p className="mt-1 text-xs text-ink/40">Last sign-in: {u.last_login_at ? formatDateTime(u.last_login_at) : "never"}</p>
              </div>
              {u.id === me.id ? (
                <form action={changeRole} className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-ink/60">{ROLE_LABELS[u.role]}</span>
                  <input type="hidden" name="user_id" value={u.id} />
                  <input type="hidden" name="role" value={u.role} />
                  {deptSelect(u.department)}
                  <button className="rounded-xl px-3 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50">Save</button>
                </form>
              ) : (
                <div className="flex flex-col gap-3 lg:items-end">
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={changeRole} className="flex flex-wrap gap-2">
                      <input type="hidden" name="user_id" value={u.id} />
                      <select name="role" defaultValue={u.role} aria-label="Role" className="rounded-xl border-0 bg-slate-50 px-3 py-2 text-sm ring-1 ring-inset ring-black/10">
                        {STAFF_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </select>
                      {deptSelect(u.department)}
                      <button className="rounded-xl px-3 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50">Save</button>
                    </form>
                    <form action={setUserStatus}>
                      <input type="hidden" name="user_id" value={u.id} />
                      <input type="hidden" name="action" value={u.status === "disabled" ? "enable" : "disable"} />
                      <button className="rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 ring-1 ring-black/10 hover:bg-rose-50">
                        {u.status === "disabled" ? "Enable" : "Disable"}
                      </button>
                    </form>
                  </div>
                  {u.status !== "disabled" && (
                    <IssueLinkButton userId={u.id} label={u.status === "invited" ? "New invite link" : "Password reset link"} name={u.name} email={u.email} phone={u.phone} />
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
