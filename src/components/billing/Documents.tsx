import type { Invoice, Payment, Quotation } from "@/lib/billing";
import { INVOICE_KIND_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/billing-labels";
import { computeTotals, depositOf, lineTotal, naira, type LineItem } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { agency as brand } from "@/lib/site";
const AGENCY_NAME = brand.name;
import { formatDateTime } from "@/lib/format";

type Party = { name: string; company: string; email: string; phone: string };
type ProjectRef = { title: string; reference: string };

const day = (d: string | null | undefined) => (d ? formatDateTime(d.length === 10 ? `${d}T12:00:00Z` : d, false) : "—");

async function Shell({
  kind,
  reference,
  meta,
  client,
  project,
  stamp,
  children,
}: {
  kind: string;
  reference: string;
  meta: [string, string][];
  client: Party | null;
  project: ProjectRef | null;
  stamp?: { text: string; tone: "green" | "grey" | "red" };
  children: React.ReactNode;
}) {
  const { agency, billing } = await getSettings();
  return (
    <article className="relative overflow-hidden rounded-3xl bg-white ring-1 ring-black/5 print:rounded-none print:ring-0">
      {stamp && (
        <span
          className={`absolute right-6 top-28 rotate-[-8deg] rounded-lg border-4 px-4 py-1 font-display text-2xl font-black uppercase tracking-widest opacity-80 sm:right-10 ${
            stamp.tone === "green" ? "border-emerald-500 text-emerald-600" : stamp.tone === "red" ? "border-rose-400 text-rose-500" : "border-slate-300 text-slate-400"
          }`}
        >
          {stamp.text}
        </span>
      )}
      <header className="flex flex-col gap-6 border-b border-black/5 bg-brand-900 p-6 text-white sm:flex-row sm:items-start sm:justify-between sm:p-10 print:bg-white print:text-ink">
        <div>
          <p className="font-display text-xl font-bold">{billing.legalName}</p>
          <p className="mt-1 text-sm text-white/65 print:text-ink/60">{billing.address}</p>
          <p className="text-sm text-white/65 print:text-ink/60">{agency.email} · {agency.phone}</p>
          {billing.rcNumber && <p className="text-sm text-white/65 print:text-ink/60">RC {billing.rcNumber}</p>}
        </div>
        <div className="sm:text-right">
          <p className="font-display text-3xl font-bold uppercase tracking-wide text-sun-300 print:text-brand-900">{kind}</p>
          <p className="mt-1 font-mono text-sm">{reference}</p>
        </div>
      </header>

      <div className="grid gap-6 border-b border-black/5 p-6 sm:grid-cols-3 sm:p-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink/45">Prepared for</p>
          {client ? (
            <div className="mt-1.5 text-sm text-ink/80 [overflow-wrap:anywhere]">
              <p className="font-semibold text-ink">{client.name}</p>
              {client.company && <p>{client.company}</p>}
              <p>{client.email}</p>
              {client.phone && <p>{client.phone}</p>}
            </div>
          ) : (
            <p className="mt-1.5 text-sm text-ink/50">—</p>
          )}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink/45">Project</p>
          {project && (
            <div className="mt-1.5 text-sm text-ink/80">
              <p className="font-semibold text-ink">{project.title}</p>
              <p className="font-mono text-xs">{project.reference}</p>
            </div>
          )}
        </div>
        <dl className="space-y-1 text-sm sm:text-right">
          {meta.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 sm:block">
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink/45">{k}</dt>
              <dd className="font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="space-y-8 p-6 sm:p-10">{children}</div>
    </article>
  );
}

function ItemsTable({ items, rows }: { items: LineItem[]; rows: [string, string, boolean?][] }) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[30rem] text-left text-sm">
          <thead className="border-b-2 border-brand-900 text-xs uppercase tracking-wider text-ink/50">
            <tr>
              <th className="py-2 pr-3 font-semibold">Description</th>
              <th className="px-3 py-2 text-right font-semibold">Qty</th>
              <th className="px-3 py-2 text-right font-semibold">Unit price</th>
              <th className="py-2 pl-3 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {items.map((i, n) => (
              <tr key={n}>
                <td className="py-3 pr-3 text-ink">{i.description}</td>
                <td className="px-3 py-3 text-right text-ink/70">{i.quantity}</td>
                <td className="px-3 py-3 text-right text-ink/70">{naira(i.unit_price)}</td>
                <td className="py-3 pl-3 text-right font-medium text-ink">{naira(lineTotal(i))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="ml-auto mt-4 max-w-xs space-y-1.5 text-sm">
        {rows.map(([k, v, strong]) => (
          <div key={k} className={`flex justify-between gap-6 ${strong ? "border-t border-black/10 pt-2 font-display text-lg font-bold text-brand-900" : "text-ink/70"}`}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/45">{title}</h3>
      <div className="text-[15px] leading-relaxed text-ink/80">{children}</div>
    </section>
  );
}

export function QuoteDocument({ q, client, project, expired }: { q: Quotation; client: Party | null; project: ProjectRef | null; expired?: boolean }) {
  const t = computeTotals(q.items, q.discount, q.tax_percent);
  const deposit = depositOf(t.total, q.deposit_percent);
  const deliverables = q.deliverables.split("\n").map((x) => x.trim()).filter(Boolean);
  const stamp =
    q.status === "accepted" ? ({ text: "Accepted", tone: "green" } as const)
    : q.status === "declined" ? ({ text: "Changes requested", tone: "red" } as const)
    : q.status === "superseded" || q.status === "withdrawn" || expired ? ({ text: expired ? "Expired" : "Not current", tone: "grey" } as const)
    : q.status === "draft" ? ({ text: "Draft", tone: "grey" } as const)
    : undefined;
  return (
    <Shell
      kind="Quotation"
      reference={`${q.reference}${q.version > 1 ? ` · v${q.version}` : ""}`}
      meta={[
        ["Date", day(q.sent_at ?? q.created_at)],
        ["Valid until", day(q.valid_until)],
      ]}
      client={client}
      project={project}
      stamp={stamp}
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-brand-900">{q.title}</h2>
        {q.summary && <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink/75">{q.summary}</p>}
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        {deliverables.length > 0 && (
          <div className="sm:col-span-2">
            <Block title="Deliverables">
              <ul className="list-disc space-y-1 pl-5">{deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
            </Block>
          </div>
        )}
        <div className="space-y-4">
          {q.timeline && <Block title="Timeline">{q.timeline}</Block>}
          <Block title="Revisions included">{q.revisions === 1 ? "1 round" : `${q.revisions} rounds`}</Block>
        </div>
      </div>
      <ItemsTable
        items={q.items}
        rows={[
          ["Subtotal", naira(t.subtotal)],
          ...(t.discount ? ([["Discount", `− ${naira(t.discount)}`]] as [string, string][]) : []),
          ...(t.tax ? ([[`VAT (${q.tax_percent}%)`, naira(t.tax)]] as [string, string][]) : []),
          ["Total", naira(t.total), true],
        ]}
      />
      {q.deposit_percent > 0 && (
        <Block title="Payment schedule">
          {q.deposit_percent >= 100 ? (
            <p>Full payment of <b>{naira(t.total)}</b> before work begins.</p>
          ) : (
            <ul className="space-y-1">
              <li className="flex justify-between gap-4 rounded-xl bg-slate-50 px-4 py-2.5">
                <span>{q.deposit_percent}% deposit — before work begins</span>
                <b>{naira(deposit)}</b>
              </li>
              <li className="flex justify-between gap-4 rounded-xl bg-slate-50 px-4 py-2.5">
                <span>{100 - q.deposit_percent}% balance — before final files are released</span>
                <b>{naira(t.total - deposit)}</b>
              </li>
            </ul>
          )}
        </Block>
      )}
      {q.terms && (
        <Block title="Terms">
          <p className="whitespace-pre-line text-sm">{q.terms}</p>
        </Block>
      )}
      {q.status === "accepted" && (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          Accepted by <b>{q.accepted_name}</b> on {formatDateTime(q.responded_at)}.
        </p>
      )}
      {q.status === "declined" && q.decline_reason && (
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-200">
          Changes requested on {formatDateTime(q.responded_at)}: “{q.decline_reason}”
        </p>
      )}
    </Shell>
  );
}

export async function InvoiceDocument({
  inv,
  client,
  project,
  confirmed,
}: {
  inv: Invoice;
  client: Party | null;
  project: ProjectRef | null;
  confirmed: Payment[];
}) {
  const { billing } = await getSettings();
  const due = inv.status === "void" ? 0 : Math.max(0, inv.amount - inv.amount_paid);
  const stamp = inv.status === "paid" ? ({ text: "Paid", tone: "green" } as const) : inv.status === "void" ? ({ text: "Void", tone: "grey" } as const) : undefined;
  return (
    <Shell
      kind="Invoice"
      reference={inv.reference}
      meta={[
        ["Issued", day(inv.created_at)],
        ["Due", inv.due_date ? day(inv.due_date) : "On receipt"],
        ["Type", INVOICE_KIND_LABELS[inv.kind]],
      ]}
      client={client}
      project={project}
      stamp={stamp}
    >
      <h2 className="font-display text-2xl font-bold text-brand-900">{inv.title}</h2>
      <ItemsTable
        items={inv.items}
        rows={[
          ["Invoice total", naira(inv.amount)],
          ["Paid", `− ${naira(inv.amount_paid)}`],
          ["Balance due", naira(due), true],
        ]}
      />
      {confirmed.length > 0 && (
        <Block title="Payments received">
          <ul className="space-y-1 text-sm">
            {confirmed.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-emerald-50/60 px-4 py-2.5">
                <span>
                  {day(p.paid_on ?? p.verified_at)} · {PAYMENT_METHOD_LABELS[p.method]} · receipt <span className="font-mono">{p.receipt_number}</span>
                </span>
                <b>{naira(p.amount)}</b>
              </li>
            ))}
          </ul>
        </Block>
      )}
      {inv.notes && (
        <Block title="Notes">
          <p className="whitespace-pre-line text-sm">{inv.notes}</p>
        </Block>
      )}
      {billing.bank.accountNumber && due > 0 && (
        <Block title="Pay by bank transfer">
          <p className="text-sm">
            {billing.bank.bankName} · <b>{billing.bank.accountNumber}</b> · {billing.bank.accountName}. Use <b className="font-mono">{inv.reference}</b> as the payment reference.
          </p>
        </Block>
      )}
    </Shell>
  );
}

export function ReceiptDocument({ p, inv, client, project }: { p: Payment; inv: Invoice; client: Party | null; project: ProjectRef | null }) {
  return (
    <Shell
      kind="Receipt"
      reference={p.receipt_number ?? "—"}
      meta={[
        ["Date paid", day(p.paid_on ?? p.verified_at)],
        ["Invoice", inv.reference],
      ]}
      client={client}
      project={project}
      stamp={{ text: "Paid", tone: "green" }}
    >
      <div className="rounded-2xl bg-emerald-50 p-6 text-center ring-1 ring-emerald-200">
        <p className="text-sm text-emerald-800">Amount received</p>
        <p className="mt-1 font-display text-4xl font-bold text-emerald-700">{naira(p.amount)}</p>
        <p className="mt-2 text-sm text-emerald-800/80">
          {PAYMENT_METHOD_LABELS[p.method]}
          {p.provider_reference && <> · ref <span className="font-mono">{p.provider_reference}</span></>}
        </p>
      </div>
      <dl className="grid gap-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wider text-ink/45">For</dt>
          <dd className="mt-1 text-ink">{inv.title}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wider text-ink/45">Invoice total</dt>
          <dd className="mt-1 text-ink">{naira(inv.amount)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wider text-ink/45">Invoice balance now</dt>
          <dd className="mt-1 text-ink">{naira(inv.status === "void" ? 0 : Math.max(0, inv.amount - inv.amount_paid))}</dd>
        </div>
      </dl>
      <p className="text-center text-sm text-ink/50">Thank you for your business. — {AGENCY_NAME}</p>
    </Shell>
  );
}
