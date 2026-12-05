import { requireManager } from "@/lib/auth";
import Link from "next/link";
import { db } from "@/lib/db";
import { APPLICATION_STATUSES, STATUS_LABELS, departments, getDepartment } from "@/lib/internship";
import { formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { SetupError } from "@/components/SetupError";
import type { Application } from "@/lib/db";

function param(v: string | string[] | undefined) {
  return typeof v === "string" ? v : "";
}

export default async function ApplicationsPage({ searchParams }: PageProps<"/admin/applications">) {
  await requireManager();
  const sp = await searchParams;
  const filters = {
    q: param(sp.q),
    department: param(sp.department),
    status: param(sp.status),
    sort: param(sp.sort) === "oldest" ? ("oldest" as const) : ("newest" as const),
  };

  let all: Application[], apps: Application[];
  try {
    [all, apps] = await Promise.all([db.list(), db.list(filters)]);
  } catch (error) {
    console.error("[mg] admin list failed", error);
    return <SetupError error={error} />;
  }
  const count = (fn: (s: string) => boolean) => all.filter((a) => fn(a.status)).length;
  const filtered = Boolean(filters.q || filters.department || filters.status);
  const exportQuery = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();

  const stats = [
    { label: "Total applications", value: all.length, tone: "text-brand-900" },
    { label: "New", value: count((s) => s === "new"), tone: "text-brand-600" },
    { label: "Shortlisted", value: count((s) => s === "shortlisted"), tone: "text-violet-600" },
    { label: "Interviews", value: count((s) => s === "interview_scheduled"), tone: "text-sky-600" },
    { label: "Accepted", value: count((s) => s === "accepted"), tone: "text-emerald-600" },
  ];

  const max = Math.max(1, ...departments.map((d) => all.filter((a) => a.department === d.id).length));

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Internship applications</h1>
          <p className="mt-1 text-ink/60">Review, shortlist and track applicants across all departments.</p>
        </div>
        <a
          href={`/admin/export${exportQuery ? `?${exportQuery}` : ""}`}
          className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50"
        >
          ↓ Export CSV{filtered ? " (filtered)" : ""}
        </a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-white p-5 ring-1 ring-black/5">
            <p className="text-xs font-medium uppercase tracking-wider text-ink/45">{s.label}</p>
            <p className={`mt-2 font-display text-3xl font-bold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Department breakdown */}
      <div className="rounded-2xl bg-white p-5 ring-1 ring-black/5 sm:p-6">
        <h2 className="text-sm font-semibold text-ink/80">By department</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-5">
          {departments.map((d) => {
            const n = all.filter((a) => a.department === d.id).length;
            return (
              <Link key={d.id} href={`/admin/applications?department=${d.id}`} className="group">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="truncate text-ink/70 group-hover:text-brand-700">{d.name}</span>
                  <span className="font-semibold text-ink">{n}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full bg-gradient-to-r ${d.accent}`} style={{ width: `${(n / max) * 100}%` }} />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <form className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5 lg:flex-row lg:items-center">
        <input
          name="q"
          defaultValue={filters.q}
          placeholder="Search name, email, phone, city or reference…"
          className="min-w-0 flex-1 rounded-xl border-0 bg-slate-50 px-4 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600"
        />
        <div className="grid grid-cols-3 gap-3 lg:flex">
          <select name="department" defaultValue={filters.department} className={selectCls}>
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select name="status" defaultValue={filters.status} className={selectCls}>
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
          <select name="sort" defaultValue={filters.sort} className={selectCls}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button className="flex-1 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">Filter</button>
          {filtered && (
            <Link href="/admin/applications" className="rounded-xl px-4 py-2.5 text-sm font-medium text-ink/60 ring-1 ring-black/10 hover:bg-slate-50">
              Clear
            </Link>
          )}
        </div>
      </form>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
        {apps.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-display text-lg font-semibold text-brand-900">
              {all.length === 0 ? "No applications yet" : "No applications match these filters"}
            </p>
            <p className="mt-1 text-sm text-ink/55">
              {all.length === 0 ? "Share the careers page to start receiving applications." : "Try clearing a filter."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-slate-50/70 text-xs uppercase tracking-wider text-ink/45">
                <tr>
                  <th className="px-5 py-3 font-medium">Applicant</th>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="hidden px-5 py-3 font-medium md:table-cell">Location</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="hidden px-5 py-3 font-medium sm:table-cell">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {apps.map((a) => {
                  const d = getDepartment(a.department);
                  return (
                    <tr key={a.id} className="group relative hover:bg-brand-50/40">
                      <td className="px-5 py-4">
                        <Link href={`/admin/applications/${a.id}`} className="font-semibold text-ink after:absolute after:inset-0 group-hover:text-brand-700">
                          {a.full_name}
                        </Link>
                        <p className="mt-0.5 font-mono text-xs text-ink/45">{a.reference}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="flex items-center gap-2">
                          <span className={`size-2.5 shrink-0 rounded-full bg-gradient-to-br ${d?.accent}`} />
                          <span className="text-ink/80">{d?.name}</span>
                        </span>
                        {a.second_department && (
                          <p className="mt-0.5 pl-4.5 text-xs text-ink/45">2nd: {getDepartment(a.second_department)?.short}</p>
                        )}
                      </td>
                      <td className="hidden px-5 py-4 text-ink/65 md:table-cell">{a.city}, {a.state}</td>
                      <td className="px-5 py-4"><StatusBadge status={a.status} /></td>
                      <td className="hidden px-5 py-4 text-ink/55 sm:table-cell">{formatDateTime(a.created_at, false)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {apps.length > 0 && (
          <p className="border-t border-black/5 px-5 py-3 text-xs text-ink/45">
            Showing {apps.length} of {all.length} applications
          </p>
        )}
      </div>
    </div>
  );
}

const selectCls =
  "rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600";
