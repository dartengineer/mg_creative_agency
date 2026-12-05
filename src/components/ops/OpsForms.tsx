"use client";

import { addExpense, postAnnouncement, saveSettings, type OpsState } from "@/lib/ops-actions";
import { EXPENSE_CATEGORIES, EXPENSE_METHODS } from "@/lib/ops-labels";
import { useFormAction } from "../useFormAction";
import { fieldCls } from "../AccountForms";

const btn = "rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60";
const label = "block text-xs font-medium text-ink/60";

function Feedback({ state }: { state: OpsState }) {
  if (state?.error) return <p className="text-sm font-medium text-rose-600" role="alert">{state.error}</p>;
  if (state?.ok) return <p className="text-sm font-medium text-emerald-700" role="status">{state.ok}</p>;
  return null;
}

function F({ name, title, defaultValue, hint, ...rest }: { name: string; title: string; defaultValue?: string | number; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={label}>
      {title}
      <input name={name} defaultValue={defaultValue} className={fieldCls} {...rest} />
      {hint && <span className="mt-1 block text-[11px] font-normal text-ink/40">{hint}</span>}
    </label>
  );
}

/* ───────────────────────── Settings ───────────────────────── */

export type SettingsValues = {
  agency: { email: string; phone: string; whatsapp: string; location: string; hours: string; socials: { label: string; href: string }[] };
  billing: {
    legalName: string;
    address: string;
    rcNumber: string;
    depositPercent: number;
    vatPercent: number;
    quoteValidDays: number;
    bank: { bankName: string; accountName: string; accountNumber: string };
    defaultTerms: string;
  };
};

const SOCIALS = ["Instagram", "LinkedIn", "Behance", "X", "TikTok", "YouTube"];

export function SettingsForm({ values }: { values: SettingsValues }) {
  const [state, onSubmit, pending] = useFormAction(saveSettings, null);
  const { agency: a, billing: b } = values;
  const social = (l: string) => a.socials.find((x) => x.label === l)?.href ?? "";
  const section = "space-y-4 rounded-3xl bg-white p-6 ring-1 ring-black/5";
  const h2 = "font-display text-lg font-semibold text-brand-900";
  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <section className={section}>
        <div>
          <h2 className={h2}>Contact details</h2>
          <p className="text-xs text-ink/50">Shown in the website footer, contact page, client portal and on quotes, invoices and receipts.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <F name="email" title="Email" type="email" required defaultValue={a.email} />
          <F name="phone" title="Phone (as shown)" required defaultValue={a.phone} placeholder="+234 801 234 5678" />
          <F name="whatsapp" title="WhatsApp number" defaultValue={a.whatsapp} placeholder="2348012345678" hint="International format, digits only — used for wa.me links." inputMode="numeric" />
          <F name="location" title="Location" defaultValue={a.location} />
          <F name="hours" title="Working hours" defaultValue={a.hours} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SOCIALS.map((l) => (
            <F key={l} name={`social_${l.toLowerCase()}`} title={`${l} link`} type="url" defaultValue={social(l)} placeholder="https://…" />
          ))}
        </div>
      </section>

      <section className={section}>
        <div>
          <h2 className={h2}>Business & documents</h2>
          <p className="text-xs text-ink/50">Printed on quotations, invoices and receipts.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <F name="legal_name" title="Registered business name" defaultValue={b.legalName} />
          <F name="rc_number" title="CAC registration number (RC/BN)" defaultValue={b.rcNumber} />
          <label className={`${label} sm:col-span-2`}>
            Business address
            <input name="address" defaultValue={b.address} className={fieldCls} />
          </label>
        </div>
      </section>

      <section className={section}>
        <div>
          <h2 className={h2}>Pricing defaults</h2>
          <p className="text-xs text-ink/50">Pre-filled on every new quotation — you can still change them per quote.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <F name="deposit_percent" title="Deposit %" type="number" min={0} max={100} required defaultValue={b.depositPercent} />
          <F name="vat_percent" title="VAT %" type="number" min={0} max={50} step="0.5" required defaultValue={b.vatPercent} hint="7.5 if VAT-registered, otherwise 0." />
          <F name="quote_valid_days" title="Quotes valid for (days)" type="number" min={1} max={365} required defaultValue={b.quoteValidDays} />
        </div>
        <label className={label}>
          Default terms (one per line)
          <textarea name="default_terms" rows={5} defaultValue={b.defaultTerms} className={`${fieldCls} resize-y`} />
        </label>
      </section>

      <section className={section}>
        <div>
          <h2 className={h2}>Bank transfer</h2>
          <p className="text-xs text-ink/50">Clients see this on unpaid invoices. Leave the account number empty to hide the bank-transfer option.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <F name="bank_name" title="Bank" defaultValue={b.bank.bankName} placeholder="e.g. GTBank" />
          <F name="account_name" title="Account name" defaultValue={b.bank.accountName} />
          <F name="account_number" title="Account number" defaultValue={b.bank.accountNumber} inputMode="numeric" maxLength={10} placeholder="10 digits" />
        </div>
      </section>

      <div className="sticky bottom-4 flex flex-wrap items-center gap-4 rounded-2xl bg-white/95 p-4 shadow-lg ring-1 ring-black/5 backdrop-blur">
        <button disabled={pending} className={btn}>{pending ? "Saving…" : "Save settings"}</button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

/* ───────────────────────── Announcements ───────────────────────── */

export function AnnouncementForm({ departments, fixedDepartment, canPin }: { departments: { id: string; name: string }[]; fixedDepartment?: string; canPin: boolean }) {
  const [state, onSubmit, pending] = useFormAction(postAnnouncement, null);
  return (
    <form key={state?.at ?? "new"} onSubmit={onSubmit} className="space-y-3">
      <input name="title" required placeholder="Title, e.g. Studio closed on Friday" className={`${fieldCls} mt-0`} />
      <textarea name="body" rows={3} placeholder="Details (optional)" className={`${fieldCls} mt-0 resize-y`} />
      <div className="flex flex-wrap items-center gap-3">
        {fixedDepartment ? (
          <span className="text-xs text-ink/55">To: {fixedDepartment}</span>
        ) : (
          <select name="department" aria-label="Audience" className={`${fieldCls} mt-0 w-auto`}>
            <option value="">Whole team</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
        {canPin && (
          <label className="flex items-center gap-2 text-xs text-ink/60">
            <input type="checkbox" name="pinned" className="accent-brand-700" /> Pin to top
          </label>
        )}
        <button disabled={pending} className={`${btn} ml-auto`}>{pending ? "Posting…" : "Post"}</button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

/* ───────────────────────── Expenses ───────────────────────── */

export function ExpenseForm({ today, projects }: { today: string; projects: { id: string; name: string }[] }) {
  const [state, onSubmit, pending] = useFormAction(addExpense, null);
  return (
    <form key={state?.at ?? "new"} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <F name="amount" title="Amount (₦)" required inputMode="decimal" placeholder="25,000" />
      <F name="spent_on" title="Date" type="date" required defaultValue={today} />
      <label className={label}>
        Category
        <select name="category" defaultValue="software" className={fieldCls}>
          {Object.entries(EXPENSE_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className={`${label} sm:col-span-2`}>
        What was it for?
        <input name="description" required className={fieldCls} placeholder="e.g. Adobe Creative Cloud — December" />
      </label>
      <F name="vendor" title="Paid to" placeholder="e.g. Adobe" />
      <label className={label}>
        Method
        <select name="method" defaultValue="bank_transfer" className={fieldCls}>
          {Object.entries(EXPENSE_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className={label}>
        Project (optional)
        <select name="project_id" defaultValue="" className={fieldCls}>
          <option value="">General / overhead</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <F name="reference" title="Receipt / reference" placeholder="e.g. bank ref, invoice no." />
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-3">
        <button disabled={pending} className={btn}>{pending ? "Saving…" : "Record expense"}</button>
        <Feedback state={state} />
      </div>
    </form>
  );
}
