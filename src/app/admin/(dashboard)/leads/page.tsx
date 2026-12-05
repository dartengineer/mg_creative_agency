import { requireManager } from "@/lib/auth";
import Link from "next/link";
import { leadsDb, type Lead } from "@/lib/db";
import { LEAD_STATUSES, LEAD_STATUS_LABELS } from "@/lib/leads";
import { getService, services } from "@/lib/site";
import { formatDateTime } from "@/lib/format";
import { LeadStatusBadge } from "@/components/StatusBadge";
import { SetupError } from "@/components/SetupError";

function param(v: string | string[] | undefined) {
  return typeof v === "string" ? v : "";
}

export default async function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  await requireManager();
  const sp = await searchParams;
  const filters = {
    q: param(sp.q),
    type: param(sp.type),
    status: param(sp.status),
    service: param(sp.service),
    sort: param(sp.sort) === "oldest" ? ("oldest" as const) : ("newest" as const),
  };

  let all: Lead[], leads: Lead[];
  try {
    [all, leads] = await Promise.all([leadsDb.list(), leadsDb.list(filters)]);
  } catch (error) {
    console.error("[mg] leads list failed", error);
    return <SetupError error={error} />;
  }

  const filtered = Boolean(filters.q || filters.type || filters.status || filters.service);
  const exportQuery = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const pipeline = LEAD_STATUSES.map((s) => ({ s, n: all.filter((l) => l.status === s).length }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Leads</h1>
          <p className="mt-1 text-ink/60">Project briefs and contact enquiries from the website.</p>
        </div>
        <a
          href={`/admin/leads-export${exportQuery ? `?${exportQuery}` : ""}`}
          className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50"
        >
          ↓ Export CSV{filtered ? " (filtered)" : ""}
        </a>
      </div>

      {/* Pipeline */}
      <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {pipeline.map(({ s, n }) => (
          <Link
            key={s}
            href={filters.status === s ? "/admin/leads" : `/admin/leads?status=${s}`}
            className={`rounded-2xl bg-white p-4 ring-1 transition hover:ring-brand-300 ${filters.status === s ? "ring-2 ring-brand-600" : "ring-black/5"}`}
          >
            <p className="text-xs font-medium uppercase tracking-wider text-ink/45">{LEAD_STATUS_LABELS[s]}</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-brand-900">{n}</p>
          </Link>
        ))}
      </div>

      <form className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/5 lg:flex-row lg:items-center">
        <input
          name="q"
          defaultValue={filters.q}
          placeholder="Search name, email, company, phone or reference…"
          className="min-w-0 flex-1 rounded-xl border-0 bg-slate-50 px-4 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:flex">
          <select name="type" defaultValue={filters.type} className={selectCls}>
            <option value="">All types</option>
            <option value="project">Project briefs</option>
            <option value="contact">Contact messages</option>
          </select>
          <select name="service" defaultValue={filters.service} className={selectCls}>
            <option value="">All services</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select name="status" defaultValue={filters.status} className={selectCls}>
            <option value="">All stages</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{LEAD_STATUS_LABELS[s]}</option>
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
            <Link href="/admin/leads" className="rounded-xl px-4 py-2.5 text-sm font-medium text-ink/60 ring-1 ring-black/10 hover:bg-slate-50">
              Clear
            </Link>
          )}
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-black/5">
        {leads.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-display text-lg font-semibold text-brand-900">{all.length ? "No leads match these filters" : "No leads yet"}</p>
            <p className="mt-1 text-sm text-ink/55">
              {all.length ? "Try clearing a filter." : "Enquiries from Start a Project and Contact will appear here."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-slate-50/70 text-xs uppercase tracking-wider text-ink/45">
                <tr>
                  <th className="px-5 py-3 font-medium">Contact</th>
                  <th className="px-5 py-3 font-medium">Request</th>
                  <th className="hidden px-5 py-3 font-medium md:table-cell">Budget</th>
                  <th className="px-5 py-3 font-medium">Stage</th>
                  <th className="hidden px-5 py-3 font-medium sm:table-cell">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {leads.map((l) => (
                  <tr key={l.id} className="group relative hover:bg-brand-50/40">
                    <td className="px-5 py-4">
                      <Link href={`/admin/leads/${l.id}`} className="font-semibold text-ink after:absolute after:inset-0 group-hover:text-brand-700">
                        {l.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-ink/45">
                        {l.company ? `${l.company} · ` : ""}
                        <span className="font-mono">{l.reference}</span>
                      </p>
                    </td>
                    <td className="max-w-xs px-5 py-4">
                      <span className={`mr-2 rounded-md px-1.5 py-0.5 text-[11px] font-semibold uppercase ${l.type === "project" ? "bg-sun-300/40 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
                        {l.type === "project" ? "Brief" : "Contact"}
                      </span>
                      <span className="text-ink/75">
                        {l.type === "project" ? l.services.map((s) => getService(s)?.name ?? s).join(", ") : l.subject}
                      </span>
                    </td>
                    <td className="hidden px-5 py-4 text-ink/65 md:table-cell">{l.budget || "—"}</td>
                    <td className="px-5 py-4"><LeadStatusBadge status={l.status} /></td>
                    <td className="hidden px-5 py-4 text-ink/55 sm:table-cell">{formatDateTime(l.created_at, false)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {leads.length > 0 && (
          <p className="border-t border-black/5 px-5 py-3 text-xs text-ink/45">Showing {leads.length} of {all.length} leads</p>
        )}
      </div>
    </div>
  );
}

const selectCls =
  "rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600";
