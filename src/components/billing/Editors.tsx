"use client";

import { useMemo, useState } from "react";
import { createCustomInvoice, saveQuote, type BillingState } from "@/lib/billing-actions";
import { computeTotals, depositOf, koboToInput, naira, parseNaira, type LineItem } from "@/lib/money";
import { useFormAction } from "../useFormAction";
import { fieldCls } from "../AccountForms";

type Row = { key: number; description: string; quantity: string; price: string };

let nextKey = 1;
const toRow = (i: LineItem): Row => ({ key: nextKey++, description: i.description, quantity: String(i.quantity), price: i.unit_price ? koboToInput(i.unit_price) : "" });
const blank = (): Row => ({ key: nextKey++, description: "", quantity: "1", price: "" });

function toItems(rows: Row[]): LineItem[] {
  return rows
    .map((r) => ({ description: r.description.trim(), quantity: Number(r.quantity) || 0, unit_price: parseNaira(r.price || "0") }))
    .filter((i) => i.description || i.unit_price);
}

function LineItems({ rows, setRows }: { rows: Row[]; setRows: (r: Row[]) => void }) {
  const set = (key: number, patch: Partial<Row>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  return (
    <div>
      <div className="hidden grid-cols-[minmax(0,1fr)_80px_150px_120px_32px] gap-2 px-1 pb-1 text-xs font-medium text-ink/50 sm:grid">
        <span>Description</span>
        <span>Qty</span>
        <span>Unit price (₦)</span>
        <span className="text-right">Amount</span>
        <span />
      </div>
      <ul className="space-y-3 sm:space-y-2">
        {rows.map((r, idx) => {
          const price = parseNaira(r.price || "0");
          const amount = Number.isNaN(price) ? NaN : Math.round((Number(r.quantity) || 0) * price);
          return (
            <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_80px] gap-2 rounded-xl bg-slate-50/60 p-2 ring-1 ring-black/5 sm:grid-cols-[minmax(0,1fr)_80px_150px_120px_32px] sm:items-center sm:bg-transparent sm:p-0 sm:ring-0">
              <input aria-label={`Item ${idx + 1} description`} value={r.description} onChange={(e) => set(r.key, { description: e.target.value })} placeholder="e.g. Logo design — 3 concepts" className={`${fieldCls} mt-0 col-span-2 sm:col-span-1`} />
              <input aria-label={`Item ${idx + 1} quantity`} value={r.quantity} onChange={(e) => set(r.key, { quantity: e.target.value })} inputMode="decimal" className={`${fieldCls} mt-0`} />
              <input aria-label={`Item ${idx + 1} unit price`} value={r.price} onChange={(e) => set(r.key, { price: e.target.value })} inputMode="decimal" placeholder="0" className={`${fieldCls} mt-0 ${Number.isNaN(price) ? "ring-rose-400" : ""}`} />
              <span className="self-center text-right text-sm font-medium text-ink/80">{Number.isNaN(amount) ? "—" : naira(amount)}</span>
              <button type="button" aria-label="Remove line" onClick={() => setRows(rows.length > 1 ? rows.filter((x) => x.key !== r.key) : [blank()])} className="text-lg text-ink/30 hover:text-rose-600">
                ×
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => setRows([...rows, blank()])} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
        + Add line
      </button>
    </div>
  );
}

function Feedback({ state }: { state: BillingState }) {
  return state?.error ? <p className="text-sm font-medium text-rose-600" role="alert">{state.error}</p> : null;
}

const label = "block text-xs font-medium text-ink/60";
const card = "rounded-3xl bg-white p-6 ring-1 ring-black/5 sm:p-8";

export type QuoteDefaults = {
  quote_id?: string;
  title: string;
  summary: string;
  deliverables: string;
  timeline: string;
  revisions: number;
  items: LineItem[];
  discount: number;
  tax_percent: number;
  deposit_percent: number;
  valid_until: string;
  terms: string;
};

export function QuoteEditor({ projectId, defaults }: { projectId: string; defaults: QuoteDefaults }) {
  const [state, onSubmit, pending] = useFormAction(saveQuote, null);
  const [rows, setRows] = useState<Row[]>(() => (defaults.items.length ? defaults.items.map(toRow) : [blank()]));
  const [discount, setDiscount] = useState(defaults.discount ? koboToInput(defaults.discount) : "");
  const [tax, setTax] = useState(String(defaults.tax_percent));
  const [deposit, setDeposit] = useState(String(defaults.deposit_percent));

  const items = useMemo(() => toItems(rows), [rows]);
  const d = parseNaira(discount || "0");
  const totals = computeTotals(items.filter((i) => !Number.isNaN(i.unit_price)), Number.isNaN(d) ? 0 : d, Number(tax) || 0);
  const dep = depositOf(totals.total, Number(deposit) || 0);

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <input type="hidden" name="project_id" value={projectId} />
      {defaults.quote_id && <input type="hidden" name="quote_id" value={defaults.quote_id} />}
      <input type="hidden" name="items" value={JSON.stringify(items)} />

      <section className={`${card} space-y-4`}>
        <h2 className="font-display text-lg font-semibold text-brand-900">Scope</h2>
        <label className={label}>
          Title
          <input name="title" required defaultValue={defaults.title} className={fieldCls} />
        </label>
        <label className={label}>
          Scope of work — what we&apos;ll do
          <textarea name="summary" rows={4} defaultValue={defaults.summary} className={`${fieldCls} resize-y`} />
        </label>
        <label className={label}>
          Deliverables — one per line
          <textarea name="deliverables" rows={4} defaultValue={defaults.deliverables} placeholder={"Primary logo + variations\nBrand guidelines (PDF)\nSocial media kit"} className={`${fieldCls} resize-y`} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Timeline
            <input name="timeline" defaultValue={defaults.timeline} placeholder="e.g. 3 weeks from deposit" className={fieldCls} />
          </label>
          <label className={label}>
            Revision rounds included
            <input name="revisions" type="number" min={0} max={50} defaultValue={defaults.revisions} className={fieldCls} />
          </label>
        </div>
      </section>

      <section className={`${card} space-y-5`}>
        <h2 className="font-display text-lg font-semibold text-brand-900">Price</h2>
        <LineItems rows={rows} setRows={setRows} />
        <div className="grid gap-4 border-t border-black/5 pt-5 sm:grid-cols-3">
          <label className={label}>
            Discount (₦)
            <input name="discount" value={discount} onChange={(e) => setDiscount(e.target.value)} inputMode="decimal" placeholder="0" className={fieldCls} />
          </label>
          <label className={label}>
            VAT / tax %
            <input name="tax_percent" value={tax} onChange={(e) => setTax(e.target.value)} type="number" min={0} max={50} step="0.5" className={fieldCls} />
          </label>
          <label className={label}>
            Deposit % (upfront)
            <input name="deposit_percent" value={deposit} onChange={(e) => setDeposit(e.target.value)} type="number" min={0} max={100} className={fieldCls} />
          </label>
        </div>
        <dl className="ml-auto max-w-xs space-y-1.5 text-sm">
          <Line k="Subtotal" v={naira(totals.subtotal)} />
          {totals.discount > 0 && <Line k="Discount" v={`− ${naira(totals.discount)}`} />}
          {totals.tax > 0 && <Line k={`VAT (${tax}%)`} v={naira(totals.tax)} />}
          <div className="flex justify-between border-t border-black/10 pt-2 font-display text-lg font-bold text-brand-900">
            <dt>Total</dt>
            <dd>{naira(totals.total)}</dd>
          </div>
          {Number(deposit) > 0 && Number(deposit) < 100 && <Line k={`Deposit (${deposit}%)`} v={naira(dep)} muted />}
          {Number(deposit) > 0 && Number(deposit) < 100 && <Line k="Balance on delivery" v={naira(totals.total - dep)} muted />}
        </dl>
      </section>

      <section className={`${card} space-y-4`}>
        <h2 className="font-display text-lg font-semibold text-brand-900">Terms</h2>
        <label className={`${label} max-w-xs`}>
          Valid until
          <input name="valid_until" type="date" defaultValue={defaults.valid_until} className={fieldCls} />
        </label>
        <label className={label}>
          Payment & revision terms
          <textarea name="terms" rows={5} defaultValue={defaults.terms} className={`${fieldCls} resize-y`} />
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button name="intent" value="send" disabled={pending} className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60">
          {pending ? "Saving…" : "Save & send to client"}
        </button>
        <button name="intent" value="draft" disabled={pending} className="rounded-xl px-5 py-2.5 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50 disabled:opacity-60">
          Save draft
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

function Line({ k, v, muted }: { k: string; v: string; muted?: boolean }) {
  return (
    <div className={`flex justify-between ${muted ? "text-ink/50" : "text-ink/75"}`}>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

export function InvoiceEditor({ projectId, defaultTitle }: { projectId: string; defaultTitle: string }) {
  const [state, onSubmit, pending] = useFormAction(createCustomInvoice, null);
  const [rows, setRows] = useState<Row[]>(() => [blank()]);
  const items = useMemo(() => toItems(rows), [rows]);
  const total = computeTotals(items.filter((i) => !Number.isNaN(i.unit_price))).total;
  return (
    <form onSubmit={onSubmit} className={`${card} space-y-5`}>
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px_200px]">
        <label className={label}>
          Title
          <input name="title" required defaultValue={defaultTitle} className={fieldCls} />
        </label>
        <label className={label}>
          Type
          <select name="kind" defaultValue="other" className={fieldCls}>
            <option value="other">Extra work / other</option>
            <option value="balance">Balance</option>
          </select>
        </label>
        <label className={label}>
          Due date
          <input name="due_date" type="date" className={fieldCls} />
        </label>
      </div>
      <LineItems rows={rows} setRows={setRows} />
      <p className="text-right font-display text-lg font-bold text-brand-900">Total {naira(total)}</p>
      <label className={label}>
        Note to the client (optional)
        <textarea name="notes" rows={2} className={`${fieldCls} resize-y`} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60">
          {pending ? "Issuing…" : "Issue invoice to client"}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}
