import "server-only";
import { db, leadsDb } from "./db";
import { invoices, outstanding, payments, quotations } from "./billing";
import { deliverables, tasks } from "./delivery";
import { departments as DEPTS, APPLICATION_STATUSES, STATUS_LABELS as APP_STATUS_LABELS } from "./internship";
import { LEAD_STATUS_LABELS } from "./leads";
import { EXPENSE_CATEGORIES, expenses, type ExpenseCategory } from "./ops";
import { events, PROJECT_STATUS_LABELS, projects } from "./projects";
import { getService } from "./site";
import { isStaff, users } from "./users";

/* ───────────────────────── Periods (agency time, UTC+1) ───────────────────────── */

export const PERIODS = [
  { id: "this_month", label: "This month" },
  { id: "last_month", label: "Last month" },
  { id: "this_quarter", label: "This quarter" },
  { id: "this_year", label: "This year" },
  { id: "last_12", label: "Last 12 months" },
  { id: "custom", label: "Custom" },
] as const;
export type PeriodId = (typeof PERIODS)[number]["id"];

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** ISO timestamp → YYYY-MM-DD in Lagos time. */
export const lagosDay = (iso: string | null | undefined) => (iso ? new Date(new Date(iso).getTime() + 3_600_000).toISOString().slice(0, 10) : "");
const ymd = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

export function resolvePeriod(raw: { period?: string; from?: string; to?: string }, today: string) {
  const [y, m] = today.split("-").map(Number);
  const mi = m - 1;
  let id = (PERIODS.find((p) => p.id === raw.period)?.id ?? "this_month") as PeriodId;
  let from: string;
  let to = today;
  if (id === "last_month") [from, to] = [ymd(y, mi - 1, 1), ymd(y, mi, 0)];
  else if (id === "this_quarter") from = ymd(y, mi - (mi % 3), 1);
  else if (id === "this_year") from = ymd(y, 0, 1);
  else if (id === "last_12") from = ymd(y, mi - 11, 1);
  else if (id === "custom" && DAY_RE.test(raw.from ?? "") && DAY_RE.test(raw.to ?? "") && raw.from! <= raw.to!) [from, to] = [raw.from!, raw.to!];
  else {
    id = "this_month";
    from = ymd(y, mi, 1);
  }
  const label = id === "custom" ? `${from} → ${to}` : PERIODS.find((p) => p.id === id)!.label;
  return { id, from, to, label };
}

/** Months (YYYY-MM) covered by the period, capped at 24. */
function monthsIn(from: string, to: string) {
  const out: string[] = [];
  let [y, m] = from.slice(0, 7).split("-").map(Number);
  const end = to.slice(0, 7);
  while (out.length < 24) {
    const k = `${y}-${String(m).padStart(2, "0")}`;
    out.push(k);
    if (k >= end) break;
    m++;
    if (m > 12) [y, m] = [y + 1, 1];
  }
  return out;
}

/* ───────────────────────── The report ───────────────────────── */

export async function buildReport(from: string, to: string, today: string) {
  const inP = (iso: string | null | undefined) => {
    const d = iso && iso.length === 10 ? iso : lagosDay(iso);
    return Boolean(d) && d >= from && d <= to;
  };
  const [leadList, apps, projs, invs, pays, quotes, exps, ds, ts, people, evs] = await Promise.all([
    leadsDb.list().catch(() => []),
    db.list().catch(() => []),
    projects.find({}),
    invoices.find({}),
    payments.find({ status: "success" }),
    quotations.find({ status: "accepted" }),
    expenses.find({}),
    deliverables.find({}),
    tasks.find({}),
    users.find({}),
    events.find({}),
  ]);
  const invById = new Map(invs.map((i) => [i.id, i]));
  const userById = new Map(people.map((u) => [u.id, u]));
  const clientName = (id: string) => {
    const c = userById.get(id);
    return c ? c.company || c.name : "—";
  };

  /* Leads & conversion */
  const newLeads = leadList.filter((l) => inP(l.created_at));
  const wonInPeriod = leadList.filter((l) => l.status === "won" && inP(l.updated_at));
  const byStatus = Object.entries(LEAD_STATUS_LABELS).map(([k, label]) => ({ label, count: newLeads.filter((l) => l.status === k).length }));
  const serviceCounts = new Map<string, number>();
  for (const l of newLeads) for (const s of l.services) serviceCounts.set(s, (serviceCounts.get(s) ?? 0) + 1);
  const sourceCounts = new Map<string, number>();
  for (const l of newLeads) if (l.source) sourceCounts.set(l.source, (sourceCounts.get(l.source) ?? 0) + 1);
  const decided = newLeads.filter((l) => l.status === "won" || l.status === "lost").length;
  const leads = {
    total: newLeads.length,
    projectBriefs: newLeads.filter((l) => l.type === "project").length,
    contacts: newLeads.filter((l) => l.type === "contact").length,
    won: newLeads.filter((l) => l.status === "won").length,
    wonInPeriod: wonInPeriod.length,
    conversion: newLeads.length ? Math.round((newLeads.filter((l) => l.status === "won").length / newLeads.length) * 100) : null,
    winRate: decided ? Math.round((newLeads.filter((l) => l.status === "won").length / decided) * 100) : null,
    byStatus,
    byService: [...serviceCounts].map(([id, count]) => ({ label: getService(id)?.name ?? id, count })).sort((a, b) => b.count - a.count),
    bySource: [...sourceCounts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
  };

  /* Projects */
  const live = projs.filter((p) => !p.archived);
  const completedIn = new Set(
    evs.filter((e) => /project completed|→ Completed/.test(e.detail) && inP(e.created_at)).map((e) => e.project_id),
  );
  const projectStats = {
    active: live.filter((p) => !["completed", "on_hold"].includes(p.status)).length,
    started: projs.filter((p) => inP(p.created_at)).length,
    completed: completedIn.size,
    overdue: live.filter((p) => p.due_date && p.due_date < today && !["completed", "released"].includes(p.status)).length,
    paused: live.filter((p) => p.status === "on_hold").length,
    byStatus: Object.entries(PROJECT_STATUS_LABELS).map(([k, label]) => ({ label, count: live.filter((p) => p.status === k).length })).filter((x) => x.count),
  };

  /* Money */
  const paidIn = pays.filter((p) => inP(p.verified_at));
  const kindOf = (invoiceId: string) => invById.get(invoiceId)?.kind ?? "other";
  const expIn = exps.filter((e) => inP(e.spent_on));
  const received = paidIn.reduce((s, p) => s + p.amount, 0);
  const spent = expIn.reduce((s, e) => s + e.amount, 0);
  const expenseByCategory = (Object.keys(EXPENSE_CATEGORIES) as ExpenseCategory[])
    .map((c) => ({ label: EXPENSE_CATEGORIES[c], amount: expIn.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0) }))
    .filter((x) => x.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const money = {
    received,
    deposits: paidIn.filter((p) => kindOf(p.invoice_id) === "deposit").reduce((s, p) => s + p.amount, 0),
    balances: paidIn.filter((p) => kindOf(p.invoice_id) === "balance").reduce((s, p) => s + p.amount, 0),
    otherIncome: paidIn.filter((p) => !["deposit", "balance"].includes(kindOf(p.invoice_id))).reduce((s, p) => s + p.amount, 0),
    payments: paidIn.length,
    spent,
    net: received - spent,
    outstanding: invs.reduce((s, i) => s + outstanding(i), 0),
    invoicedInPeriod: invs.filter((i) => i.status !== "void" && inP(i.created_at)).reduce((s, i) => s + i.amount, 0),
    wonValue: quotes.filter((q) => inP(q.responded_at)).reduce((s, q) => s + q.total, 0),
    expenseByCategory,
  };

  const monthly = monthsIn(from, to).map((mk) => {
    const inM = (iso: string | null | undefined) => (iso && iso.length === 10 ? iso : lagosDay(iso)).slice(0, 7) === mk;
    const rec = pays.filter((p) => inM(p.verified_at)).reduce((s, p) => s + p.amount, 0);
    const out = exps.filter((e) => inM(e.spent_on)).reduce((s, e) => s + e.amount, 0);
    return {
      month: mk,
      received: rec,
      spent: out,
      net: rec - out,
      leads: leadList.filter((l) => inM(l.created_at)).length,
      won: leadList.filter((l) => l.status === "won" && inM(l.updated_at)).length,
    };
  });

  /* Project-level payment & delivery history */
  const projectRows = projs
    .filter((p) => !p.archived || inP(p.updated_at))
    .map((p) => {
      const pInv = invs.filter((i) => i.project_id === p.id && i.status !== "void");
      const pDel = ds.filter((d) => d.project_id === p.id);
      return {
        id: p.id,
        reference: p.reference,
        title: p.title,
        client: clientName(p.client_id),
        status: PROJECT_STATUS_LABELS[p.status],
        contract: quotes.filter((q) => q.project_id === p.id).reduce((s, q) => s + q.total, 0),
        invoiced: pInv.reduce((s, i) => s + i.amount, 0),
        paid: pInv.reduce((s, i) => s + i.amount_paid, 0),
        outstanding: pInv.reduce((s, i) => s + outstanding(i), 0),
        spent: exps.filter((e) => e.project_id === p.id).reduce((s, e) => s + e.amount, 0),
        released: pDel.filter((d) => d.status === "released").length,
        deliverables: pDel.length,
        due: p.due_date,
      };
    })
    .sort((a, b) => b.contract - a.contract || a.reference.localeCompare(b.reference));

  /* Workload by team member & department */
  const team = people.filter(isStaff);
  const workload = team
    .map((u) => {
      const mine = ts.filter((t) => t.assignee_id === u.id);
      return {
        id: u.id,
        name: u.name,
        department: DEPTS.find((d) => d.id === u.department)?.name ?? "—",
        open: mine.filter((t) => t.status !== "done").length,
        overdue: mine.filter((t) => t.status !== "done" && t.due_date && t.due_date < today).length,
        done: mine.filter((t) => t.status === "done" && inP(t.completed_at)).length,
        onTime: mine.filter((t) => t.status === "done" && inP(t.completed_at) && (!t.due_date || lagosDay(t.completed_at) <= t.due_date)).length,
      };
    })
    .filter((w) => w.open || w.done || w.overdue)
    .sort((a, b) => b.open - a.open);
  const deptWorkload = [...new Set(workload.map((w) => w.department))].map((d) => {
    const rows = workload.filter((w) => w.department === d);
    return { department: d, people: rows.length, open: rows.reduce((s, r) => s + r.open, 0), overdue: rows.reduce((s, r) => s + r.overdue, 0), done: rows.reduce((s, r) => s + r.done, 0) };
  });

  /* Internship applications by department & stage */
  const appsIn = apps.filter((a) => inP(a.created_at));
  const applications = {
    total: appsIn.length,
    stages: APPLICATION_STATUSES.map((s) => ({ id: s, label: APP_STATUS_LABELS[s] })),
    rows: DEPTS.map((d) => {
      const rows = appsIn.filter((a) => a.department === d.id);
      return { department: d.name, total: rows.length, byStage: APPLICATION_STATUSES.map((s) => rows.filter((a) => a.status === s).length) };
    }),
  };

  return { leads, projects: projectStats, money, monthly, projectRows, workload, deptWorkload, applications };
}

export type Report = Awaited<ReturnType<typeof buildReport>>;
