import Link from "next/link";
import { requireManager } from "@/lib/auth";
import { INVOICE_KIND_LABELS, PAYMENT_METHOD_LABELS, invoices, isQuoteExpired, outstanding, payments, quotations } from "@/lib/billing";
import { projects } from "@/lib/projects";
import { users } from "@/lib/users";
import { naira } from "@/lib/money";
import { formatDateTime } from "@/lib/format";
import { paystackEnabled, paystackTestMode } from "@/lib/paystack";
import { getSettings } from "@/lib/settings";
import { InvoiceStatusBadge } from "@/components/StatusBadge";
import { EXPENSE_CATEGORIES, expenses } from "@/lib/ops";
import { deleteExpense } from "@/lib/ops-actions";
import { ExpenseForm } from "@/components/ops/OpsForms";
import { isoDay } from "@/lib/format";
import { SetupError } from "@/components/SetupError";

const VIEWS = [
  { id: "outstanding", label: "Outstanding" },
  { id: "paid", label: "Paid" },
  { id: "all", label: "All invoices" },
] as const;

export default async function FinancePage({ searchParams }: PageProps<"/admin/finance">) {
  await requireManager();
  const { billing } = await getSettings();
  const { view: rawView } = await searchParams;
  const view = VIEWS.find((v) => v.id === rawView)?.id ?? "outstanding";

  let data;
  try {
    data = await Promise.all([
      invoices.find({}, { order: "created_at", desc: true }),
      payments.find({}, { order: "created_at", desc: true }),
      quotations.find({ status: "sent" }, { order: "sent_at", desc: true }),
      projects.find({}),
      users.find({ role: "client" }),
      expenses.find({}, { order: "spent_on", desc: true }),
    ]);
  } catch (error) {
    return <SetupError error={error} />;
  }
  const [invs, pays, openQuotes, projs, clients, exps] = data;
  const projectById = new Map(projs.map((p) => [p.id, p]));
  const clientById = new Map(clients.map((c) => [c.id, c]));
  const who = (clientId: string) => {
    const c = clientById.get(clientId);
    return c ? c.company || c.name : "—";
  };

  const monthStart = monthStartIso();
  const confirmed = pays.filter((p) => p.status === "success");
  const claims = pays.filter((p) => p.status === "claimed");
  const liveQuotes = openQuotes.filter((q) => !isQuoteExpired(q));
  const receivedThisMonth = confirmed.filter((p) => (p.verified_at ?? "") >= monthStart).reduce((s, p) => s + p.amount, 0);
  const spentThisMonth = exps.filter((e) => e.spent_on >= monthStart.slice(0, 10)).reduce((s, e) => s + e.amount, 0);
  const stats = [
    { label: "Received this month", value: naira(receivedThisMonth), tone: "text-emerald-600" },
    { label: "Spent this month", value: naira(spentThisMonth), tone: "text-rose-600" },
    { label: "Net this month", value: naira(receivedThisMonth - spentThisMonth), tone: receivedThisMonth - spentThisMonth >= 0 ? "text-brand-900" : "text-rose-600" },
    { label: "Outstanding", value: naira(invs.reduce((s, i) => s + outstanding(i), 0)), tone: "text-amber-600" },
    { label: "Payments to verify", value: String(claims.length), tone: claims.length ? "text-rose-600" : "text-brand-900" },
    { label: "Quotes awaiting reply", value: `${liveQuotes.length} · ${naira(liveQuotes.reduce((s, q) => s + q.total, 0))}`, tone: "text-sky-700" },
  ];
  const shown = invs.filter((i) => (view === "all" ? true : view === "paid" ? i.status === "paid" : outstanding(i) > 0));

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Finance</h1>
          <p className="mt-1 text-ink/60">Quotations, invoices and payments across all projects.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/admin/finance-export?type=invoices" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50">↓ Invoices CSV</a>
          <a href="/admin/finance-export?type=payments" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50">↓ Payments CSV</a>
          <a href="/admin/finance-export?type=expenses" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50">↓ Expenses CSV</a>
          <Link href="/admin/reports" className="rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600">Reports →</Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <span className={`rounded-full px-3 py-1 font-medium ${paystackEnabled() ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"}`}>
          Paystack: {paystackEnabled() ? (paystackTestMode() ? "connected (TEST mode)" : "connected (live)") : "not connected — set PAYSTACK_SECRET_KEY"}
        </span>
        <span className={`rounded-full px-3 py-1 font-medium ${billing.bank.accountNumber ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"}`}>
          Bank transfer: {billing.bank.accountNumber ? `${billing.bank.bankName} ${billing.bank.accountNumber}` : "no account set — add it in Settings"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-white p-5 ring-1 ring-black/5">
            <p className="text-xs font-medium uppercase tracking-wider text-ink/45">{s.label}</p>
            <p className={`mt-2 font-display text-2xl font-bold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {claims.length > 0 && (
        <section className="rounded-3xl bg-amber-50 ring-1 ring-amber-200">
          <h2 className="border-b border-amber-200 px-6 py-4 font-display text-lg font-semibold text-amber-900">Payment notices to check</h2>
          <ul className="divide-y divide-amber-200/70">
            {claims.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/invoices/${c.invoice_id}`} className="flex flex-wrap items-center gap-3 px-6 py-3 text-sm hover:bg-amber-100/50">
                  <span className="font-semibold text-ink">{who(c.client_id)}</span>
                  <span className="text-ink/60">{projectById.get(c.project_id)?.title}</span>
                  <span className="ml-auto font-semibold text-ink">{naira(c.amount)}</span>
                  <span className="text-xs text-ink/50">sent {c.paid_on}{c.payer_note && ` · ${c.payer_note}`}</span>
                  <span className="font-semibold text-amber-800">Check →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-black/5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-6 py-3">
          <h2 className="font-display text-lg font-semibold text-brand-900">Invoices</h2>
          <nav className="flex rounded-xl bg-slate-100 p-1 text-sm font-medium">
            {VIEWS.map((v) => (
              <Link key={v.id} href={`/admin/finance?view=${v.id}`} scroll={false} className={`rounded-lg px-3 py-1.5 ${view === v.id ? "bg-white text-brand-700 shadow-sm" : "text-ink/55"}`}>
                {v.label}
              </Link>
            ))}
          </nav>
        </div>
        {shown.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-ink/45">{view === "outstanding" ? "Nothing outstanding. 🎉" : "No invoices yet."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/5 bg-slate-50/70 text-xs uppercase tracking-wider text-ink/45">
                <tr>
                  <th className="px-5 py-3 font-medium">Invoice</th>
                  <th className="px-5 py-3 font-medium">Client / project</th>
                  <th className="px-5 py-3 text-right font-medium">Amount</th>
                  <th className="hidden px-5 py-3 text-right font-medium sm:table-cell">Outstanding</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="hidden px-5 py-3 font-medium md:table-cell">Issued</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {shown.map((i) => (
                  <tr key={i.id} className="group relative hover:bg-brand-50/40">
                    <td className="px-5 py-3.5">
                      <Link href={`/admin/invoices/${i.id}`} className="font-mono font-semibold text-ink after:absolute after:inset-0 group-hover:text-brand-700">{i.reference}</Link>
                      <p className="text-xs text-ink/45">{INVOICE_KIND_LABELS[i.kind]}</p>
                    </td>
                    <td className="max-w-xs px-5 py-3.5">
                      <p className="font-medium text-ink">{who(i.client_id)}</p>
                      <p className="truncate text-xs text-ink/50">{projectById.get(i.project_id)?.title}</p>
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium">{naira(i.amount)}</td>
                    <td className="hidden px-5 py-3.5 text-right sm:table-cell">{naira(outstanding(i))}</td>
                    <td className="px-5 py-3.5"><InvoiceStatusBadge status={i.status} /></td>
                    <td className="hidden px-5 py-3.5 text-ink/55 md:table-cell">{formatDateTime(i.created_at, false)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl bg-white ring-1 ring-black/5">
          <h2 className="border-b border-black/5 px-6 py-4 font-display text-lg font-semibold text-brand-900">Recent payments</h2>
          {confirmed.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-ink/45">No confirmed payments yet.</p>
          ) : (
            <ul className="divide-y divide-black/5">
              {confirmed.slice(0, 12).map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-6 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{who(p.client_id)}</p>
                    <p className="truncate text-xs text-ink/50">{PAYMENT_METHOD_LABELS[p.method]} · {formatDateTime(p.verified_at)}</p>
                  </div>
                  <span className="font-semibold text-emerald-700">{naira(p.amount)}</span>
                  <a href={`/print/receipt/${p.id}`} target="_blank" className="text-xs font-semibold text-brand-700 hover:underline">Receipt</a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-3xl bg-white ring-1 ring-black/5">
          <h2 className="border-b border-black/5 px-6 py-4 font-display text-lg font-semibold text-brand-900">Quotations awaiting reply</h2>
          {openQuotes.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-ink/45">None right now.</p>
          ) : (
            <ul className="divide-y divide-black/5">
              {openQuotes.map((q) => (
                <li key={q.id}>
                  <Link href={`/admin/quotes/${q.id}`} className="flex items-center gap-3 px-6 py-3 text-sm hover:bg-brand-50/40">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">{who(q.client_id)}</p>
                      <p className="truncate text-xs text-ink/50">{q.title} · sent {formatDateTime(q.sent_at, false)}</p>
                    </div>
                    <span className="font-semibold text-ink">{naira(q.total)}</span>
                    {isQuoteExpired(q) && <span className="text-xs font-semibold text-rose-600">Expired</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-3xl bg-white ring-1 ring-black/5" id="expenses">
        <div className="border-b border-black/5 px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-brand-900">Expenses</h2>
          <p className="text-xs text-ink/45">Money going out — software, freelancers, stipends, equipment. Used for profit in Reports.</p>
        </div>
        <div className="border-b border-black/5 px-6 py-5">
          <ExpenseForm today={isoDay()} projects={projs.filter((p) => !p.archived).map((p) => ({ id: p.id, name: `${p.reference} · ${p.title}` }))} />
        </div>
        {exps.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-ink/45">No expenses recorded yet.</p>
        ) : (
          <ul className="divide-y divide-black/5">
            {exps.slice(0, 25).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 px-6 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{e.description}</p>
                  <p className="truncate text-xs text-ink/50">
                    {e.spent_on} · {EXPENSE_CATEGORIES[e.category]}{e.vendor && ` · ${e.vendor}`}{e.project_id && ` · ${projectById.get(e.project_id)?.reference ?? ""}`} · by {e.recorded_by}
                  </p>
                </div>
                <span className="font-semibold text-rose-700">− {naira(e.amount)}</span>
                <form action={deleteExpense}>
                  <input type="hidden" name="id" value={e.id} />
                  <button aria-label={`Delete expense ${e.description}`} className="px-1 text-ink/30 hover:text-rose-600">×</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function monthStartIso() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}
