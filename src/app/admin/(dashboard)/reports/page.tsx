import Link from "next/link";
import { requireManager } from "@/lib/auth";
import { buildReport, PERIODS, resolvePeriod } from "@/lib/reports";
import { naira } from "@/lib/money";
import { isoDay } from "@/lib/format";
import { SetupError } from "@/components/SetupError";
import { MonthlyChart } from "@/components/ops/MonthlyChart";

const card = "rounded-3xl bg-white ring-1 ring-black/5";
const h2 = "font-display text-lg font-semibold text-brand-900";
const th = "px-4 py-2.5 font-medium";
const td = "px-4 py-2.5";

function Tile({ label, value, tone = "text-brand-900", sub }: { label: string; value: string | number; tone?: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-black/5">
      <p className="text-[11px] font-medium uppercase tracking-wider text-ink/45">{label}</p>
      <p className={`mt-1.5 font-display text-2xl font-bold ${tone}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink/45">{sub}</p>}
    </div>
  );
}

/** Single-series horizontal bars: label + value as text, bar shows proportion. */
function Bars({ rows, format = String }: { rows: { label: string; value: number }[]; format?: (n: number) => string }) {
  if (!rows.length) return <p className="py-4 text-sm text-ink/45">Nothing in this period.</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="flex justify-between gap-3">
            <span className="truncate text-ink/70">{r.label}</span>
            <span className="font-semibold text-ink">{format(r.value)}</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-[#257de0]" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Csv({ section, qs }: { section: string; qs: string }) {
  return (
    <a href={`/admin/reports-export?section=${section}&${qs}`} className="text-xs font-semibold text-brand-700 hover:underline">↓ CSV</a>
  );
}

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  await requireManager();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const today = isoDay();
  const period = resolvePeriod({ period: one(sp.period), from: one(sp.from), to: one(sp.to) }, today);
  const qs = new URLSearchParams({ period: period.id, from: period.from, to: period.to }).toString();

  let r;
  try {
    r = await buildReport(period.from, period.to, today);
  } catch (error) {
    return <SetupError error={error} />;
  }
  const { money, leads, projects: p, applications: apps } = r;
  const pct = (n: number | null) => (n === null ? "—" : `${n}%`);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Reports</h1>
          <p className="mt-1 text-ink/60">
            {period.label} · {period.from} to {period.to}
          </p>
        </div>
        <a href={`/admin/reports-export?section=summary&${qs}`} className="self-start rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 lg:self-auto">
          ↓ Summary CSV
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {PERIODS.filter((x) => x.id !== "custom").map((x) => (
          <Link key={x.id} href={`/admin/reports?period=${x.id}`} className={`rounded-full px-4 py-2 text-sm font-medium ring-1 ${period.id === x.id ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-ink/70 ring-black/10"}`}>
            {x.label}
          </Link>
        ))}
        <form className="flex flex-wrap items-center gap-2 rounded-full bg-white py-1 pl-4 pr-1 text-sm ring-1 ring-black/10">
          <input type="hidden" name="period" value="custom" />
          <input type="date" name="from" defaultValue={period.from} aria-label="From" className="bg-transparent text-sm" />
          <span className="text-ink/40">→</span>
          <input type="date" name="to" defaultValue={period.to} aria-label="To" className="bg-transparent text-sm" />
          <button className={`rounded-full px-3 py-1.5 font-medium ${period.id === "custom" ? "bg-brand-700 text-white" : "text-brand-700 hover:bg-brand-50"}`}>Apply</button>
        </form>
      </div>

      {/* Money */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className={h2}>Money</h2>
          <Csv section="monthly" qs={qs} />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          <Tile label="Received" value={naira(money.received)} tone="text-emerald-600" sub={`${money.payments} payment${money.payments === 1 ? "" : "s"}`} />
          <Tile label="Deposits" value={naira(money.deposits)} />
          <Tile label="Balances" value={naira(money.balances)} />
          <Tile label="Spent" value={naira(money.spent)} tone="text-rose-600" />
          <Tile label="Net" value={naira(money.net)} tone={money.net >= 0 ? "text-brand-900" : "text-rose-600"} sub="received − spent" />
          <Tile label="Outstanding now" value={naira(money.outstanding)} tone="text-amber-600" />
          <Tile label="Quotes accepted" value={naira(money.wonValue)} tone="text-sky-700" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className={`${card} space-y-5 p-6`}>
            <MonthlyChart rows={r.monthly} />
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-black/5 text-xs uppercase tracking-wider text-ink/45">
                  <tr><th className={`${th} text-left`}>Month</th><th className={th}>Received</th><th className={th}>Spent</th><th className={th}>Net</th><th className={`${th} hidden sm:table-cell`}>Leads</th><th className={`${th} hidden sm:table-cell`}>Won</th></tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {r.monthly.map((m) => (
                    <tr key={m.month}>
                      <td className={`${td} text-left font-medium`}>{m.month}</td>
                      <td className={td}>{naira(m.received)}</td>
                      <td className={td}>{naira(m.spent)}</td>
                      <td className={`${td} font-semibold ${m.net < 0 ? "text-rose-600" : ""}`}>{naira(m.net)}</td>
                      <td className={`${td} hidden sm:table-cell`}>{m.leads}</td>
                      <td className={`${td} hidden sm:table-cell`}>{m.won}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className={`${card} p-6 lg:self-start`}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-ink">Expenses by category</h3>
              <a href="/admin/finance#expenses" className="text-xs font-semibold text-brand-700 hover:underline">Record →</a>
            </div>
            <Bars rows={money.expenseByCategory.map((e) => ({ label: e.label, value: e.amount }))} format={naira} />
          </div>
        </div>
      </section>

      {/* Leads */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className={h2}>Enquiries & conversion</h2>
          <Csv section="leads" qs={qs} />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Tile label="New enquiries" value={leads.total} sub={`${leads.projectBriefs} briefs · ${leads.contacts} contact`} />
          <Tile label="Became clients" value={leads.won} tone="text-emerald-600" sub="of this period's enquiries" />
          <Tile label="Conversion" value={pct(leads.conversion)} sub="won ÷ enquiries" />
          <Tile label="Win rate" value={pct(leads.winRate)} sub="won ÷ (won + lost)" />
          <Tile label="Won in period" value={leads.wonInPeriod} sub="any enquiry date" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className={`${card} p-6`}><h3 className="mb-4 font-semibold text-ink">Where they are now</h3><Bars rows={leads.byStatus.map((s) => ({ label: s.label, value: s.count }))} /></div>
          <div className={`${card} p-6`}><h3 className="mb-4 font-semibold text-ink">Services asked for</h3><Bars rows={leads.byService.map((s) => ({ label: s.label, value: s.count }))} /></div>
          <div className={`${card} p-6`}><h3 className="mb-4 font-semibold text-ink">How they found us</h3><Bars rows={leads.bySource.map((s) => ({ label: s.label, value: s.count }))} /></div>
        </div>
      </section>

      {/* Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className={h2}>Projects</h2>
          <Csv section="projects" qs={qs} />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Tile label="Active" value={p.active} />
          <Tile label="Started" value={p.started} sub="created in period" />
          <Tile label="Completed" value={p.completed} tone="text-emerald-600" sub="in period" />
          <Tile label="Overdue" value={p.overdue} tone={p.overdue ? "text-rose-600" : "text-brand-900"} sub="past due date now" />
          <Tile label="Paused" value={p.paused} sub="on hold now" />
        </div>
        <div className={`${card} overflow-hidden`}>
          <div className="border-b border-black/5 px-6 py-4">
            <h3 className="font-semibold text-ink">Payment & delivery by project</h3>
            <p className="text-xs text-ink/45">Contract = accepted quotations. Spent = expenses tagged to the project.</p>
          </div>
          {r.projectRows.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-ink/45">No projects yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-black/5 bg-slate-50/70 text-xs uppercase tracking-wider text-ink/45">
                  <tr>
                    <th className={`${th} text-left`}>Project</th><th className={`${th} text-left`}>Status</th><th className={th}>Contract</th><th className={th}>Paid</th>
                    <th className={th}>Outstanding</th><th className={th}>Spent</th><th className={th}>Delivered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {r.projectRows.map((x) => (
                    <tr key={x.id} className="hover:bg-brand-50/40">
                      <td className={`${td} text-left`}>
                        <Link href={`/admin/projects/${x.id}`} className="font-medium text-ink hover:text-brand-700">{x.title}</Link>
                        <p className="text-xs text-ink/45">{x.reference} · {x.client}</p>
                      </td>
                      <td className={`${td} whitespace-nowrap text-left text-ink/65`}>{x.status}</td>
                      <td className={td}>{naira(x.contract)}</td>
                      <td className={`${td} text-emerald-700`}>{naira(x.paid)}</td>
                      <td className={`${td} ${x.outstanding ? "font-semibold text-amber-700" : "text-ink/40"}`}>{naira(x.outstanding)}</td>
                      <td className={td}>{naira(x.spent)}</td>
                      <td className={`${td} whitespace-nowrap`}>{x.deliverables ? `${x.released}/${x.deliverables}` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Workload */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className={h2}>Team workload</h2>
          <Csv section="workload" qs={qs} />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className={`${card} overflow-x-auto`}>
            <table className="w-full text-right text-sm">
              <thead className="border-b border-black/5 bg-slate-50/70 text-xs uppercase tracking-wider text-ink/45">
                <tr><th className={`${th} text-left`}>Department</th><th className={th}>Open</th><th className={th}>Overdue</th><th className={th}>Done</th></tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {r.deptWorkload.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-ink/45">No tasks yet.</td></tr>}
                {r.deptWorkload.map((d) => (
                  <tr key={d.department}>
                    <td className={`${td} text-left font-medium`}>{d.department}<span className="ml-1 text-xs font-normal text-ink/40">· {d.people}</span></td>
                    <td className={td}>{d.open}</td>
                    <td className={`${td} ${d.overdue ? "font-semibold text-rose-600" : ""}`}>{d.overdue}</td>
                    <td className={td}>{d.done}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={`${card} overflow-x-auto`}>
            <table className="w-full text-right text-sm">
              <thead className="border-b border-black/5 bg-slate-50/70 text-xs uppercase tracking-wider text-ink/45">
                <tr><th className={`${th} text-left`}>Person</th><th className={th}>Open</th><th className={th}>Overdue</th><th className={th}>Done</th><th className={th}>On time</th></tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {r.workload.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-ink/45">No tasks yet.</td></tr>}
                {r.workload.map((w) => (
                  <tr key={w.id}>
                    <td className={`${td} text-left`}><span className="font-medium">{w.name}</span><p className="text-xs text-ink/45">{w.department}</p></td>
                    <td className={td}>{w.open}</td>
                    <td className={`${td} ${w.overdue ? "font-semibold text-rose-600" : ""}`}>{w.overdue}</td>
                    <td className={td}>{w.done}</td>
                    <td className={td}>{w.done ? `${Math.round((w.onTime / w.done) * 100)}%` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-xs text-ink/45">Open and overdue are as of today; done counts tasks completed in the period.</p>
      </section>

      {/* Applications */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className={h2}>Internship applications</h2>
          <Csv section="applications" qs={qs} />
        </div>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-right text-sm">
            <thead className="border-b border-black/5 bg-slate-50/70 text-xs uppercase tracking-wider text-ink/45">
              <tr>
                <th className={`${th} text-left`}>Department</th>
                <th className={th}>Total</th>
                {apps.stages.map((s) => <th key={s.id} className={`${th} whitespace-nowrap`}>{s.label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {apps.rows.map((row) => (
                <tr key={row.department}>
                  <td className={`${td} whitespace-nowrap text-left font-medium`}>{row.department}</td>
                  <td className={`${td} font-semibold`}>{row.total}</td>
                  {row.byStage.map((n, i) => <td key={i} className={`${td} ${n ? "" : "text-ink/25"}`}>{n}</td>)}
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-black/10 font-semibold">
              <tr>
                <td className={`${td} text-left`}>All</td>
                <td className={td}>{apps.total}</td>
                {apps.stages.map((_, i) => <td key={i} className={td}>{apps.rows.reduce((s, row) => s + row.byStage[i], 0)}</td>)}
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="text-xs text-ink/45">Applications received in the period, by their current stage.</p>
      </section>
    </div>
  );
}
