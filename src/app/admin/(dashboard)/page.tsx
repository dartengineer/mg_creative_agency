import { requireStaff } from "@/lib/auth";
import { isManager } from "@/lib/users";
import Link from "next/link";
import { db, leadsDb, type Application, type Lead } from "@/lib/db";
import { getDepartment } from "@/lib/internship";
import { getService } from "@/lib/site";
import { formatDateTime, isoDay } from "@/lib/format";
import { LeadStatusBadge, StatusBadge } from "@/components/StatusBadge";
import { SetupError } from "@/components/SetupError";
import { invoices, outstanding, payments } from "@/lib/billing";
import { naira } from "@/lib/money";
import { deliverables, tasks } from "@/lib/delivery";
import { Announcements, Workspace } from "@/components/ops/Workspace";

export default async function OverviewPage() {
  const user = await requireStaff();
  if (!isManager(user)) return <Workspace me={user} />;
  const [leadsRes, appsRes, invRes, claimRes, taskRes, delRes] = await Promise.allSettled([
    leadsDb.list(),
    db.list(),
    invoices.find({}),
    payments.find({ status: "claimed" }),
    tasks.find({}),
    deliverables.find({ status: "approved" }),
  ]);
  const overdue = taskRes.status === "fulfilled" ? taskRes.value.filter((t) => t.status !== "done" && t.due_date && t.due_date < isoDay()).length : 0;
  const toRelease = delRes.status === "fulfilled" ? delRes.value.length : 0;
  const owed = invRes.status === "fulfilled" ? invRes.value.reduce((s, i) => s + outstanding(i), 0) : 0;
  const claims = claimRes.status === "fulfilled" ? claimRes.value.length : 0;
  const leads: Lead[] = leadsRes.status === "fulfilled" ? leadsRes.value : [];
  const apps: Application[] = appsRes.status === "fulfilled" ? appsRes.value : [];

  const { now, weekAgo, monthStart } = timeRefs();
  const upcoming = apps
    .filter((a) => a.interview_at && new Date(a.interview_at).getTime() >= now)
    .sort((a, b) => a.interview_at!.localeCompare(b.interview_at!))
    .slice(0, 5);

  const stats = [
    { label: "New leads", value: leads.filter((l) => l.status === "new").length, href: "/admin/leads?status=new", tone: "text-brand-600" },
    { label: "Open pipeline", value: leads.filter((l) => !["won", "lost"].includes(l.status)).length, href: "/admin/leads", tone: "text-brand-900" },
    { label: "Won this month", value: leads.filter((l) => l.status === "won" && new Date(l.updated_at).getTime() >= monthStart).length, href: "/admin/leads?status=won", tone: "text-emerald-600" },
    { label: "New applications", value: apps.filter((a) => a.status === "new").length, href: "/admin/applications?status=new", tone: "text-violet-600" },
    { label: "Unpaid balances", value: naira(owed), href: "/admin/finance", tone: "text-amber-600" },
    { label: "Payments to verify", value: claims, href: "/admin/finance", tone: claims ? "text-rose-600" : "text-brand-900" },
    { label: "Overdue tasks", value: overdue, href: "/admin/tasks?view=overdue", tone: overdue ? "text-rose-600" : "text-brand-900" },
    { label: "Approved, not released", value: toRelease, href: "/admin/projects", tone: "text-emerald-600" },
  ];

  type Activity = { at: string; href: string; title: string; sub: string; badge: React.ReactNode };
  const activity: Activity[] = [
    ...leads.map((l) => ({
      at: l.created_at,
      href: `/admin/leads/${l.id}`,
      title: l.name,
      sub: l.type === "project" ? `Project brief · ${l.services.map((s) => getService(s)?.name).join(", ")}` : `Contact · ${l.subject}`,
      badge: <LeadStatusBadge status={l.status} />,
    })),
    ...apps.map((a) => ({
      at: a.created_at,
      href: `/admin/applications/${a.id}`,
      title: a.full_name,
      sub: `Internship · ${getDepartment(a.department)?.name}`,
      badge: <StatusBadge status={a.status} />,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Overview</h1>
        <p className="mt-1 text-ink/60">
          {leads.filter((l) => new Date(l.created_at).getTime() >= weekAgo).length} leads and{" "}
          {apps.filter((a) => new Date(a.created_at).getTime() >= weekAgo).length} applications in the last 7 days.
        </p>
      </div>

      {leadsRes.status === "rejected" && <SetupError error={leadsRes.reason} />}
      {appsRes.status === "rejected" && <SetupError error={appsRes.reason} />}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-2xl bg-white p-5 ring-1 ring-black/5 transition hover:ring-brand-300">
            <p className="text-xs font-medium uppercase tracking-wider text-ink/45">{s.label}</p>
            <p className={`mt-2 font-display text-3xl font-bold ${s.tone}`}>{s.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="rounded-3xl bg-white ring-1 ring-black/5">
          <h2 className="border-b border-black/5 px-6 py-4 font-display text-lg font-semibold text-brand-900">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-ink/50">Nothing yet. New enquiries and applications will show up here.</p>
          ) : (
            <ul className="divide-y divide-black/5">
              {activity.map((a) => (
                <li key={a.href}>
                  <Link href={a.href} className="flex items-center gap-4 px-6 py-4 hover:bg-brand-50/40">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{a.title}</p>
                      <p className="truncate text-sm text-ink/55">{a.sub}</p>
                    </div>
                    <div className="hidden sm:block">{a.badge}</div>
                    <span className="w-24 shrink-0 text-right text-xs text-ink/45">{formatDateTime(a.at, false)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6 lg:self-start">
        <section className="rounded-3xl bg-white ring-1 ring-black/5">
          <h2 className="border-b border-black/5 px-6 py-4 font-display text-lg font-semibold text-brand-900">Upcoming interviews</h2>
          {upcoming.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-ink/50">No interviews scheduled.</p>
          ) : (
            <ul className="divide-y divide-black/5">
              {upcoming.map((a) => (
                <li key={a.id}>
                  <Link href={`/admin/applications/${a.id}`} className="block px-6 py-4 hover:bg-brand-50/40">
                    <p className="font-semibold text-ink">{a.full_name}</p>
                    <p className="text-sm text-ink/55">
                      {formatDateTime(a.interview_at)} · {getDepartment(a.department)?.short}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <Announcements me={user} />
        </div>
      </div>
    </div>
  );
}

/** Reference times for "this week" / "this month" stats (server render, per request). */
function timeRefs() {
  const d = new Date();
  const now = d.getTime();
  return {
    now,
    weekAgo: now - 7 * 24 * 60 * 60 * 1000,
    monthStart: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
  };
}
