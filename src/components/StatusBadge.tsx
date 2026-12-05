import {
  INVOICE_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  QUOTE_STATUS_LABELS,
  type InvoiceStatus,
  type PaymentStatus,
  type QuoteStatus,
} from "@/lib/billing-labels";
import { STATUS_LABELS, type ApplicationStatus } from "@/lib/internship";
import { LEAD_STATUS_LABELS, type LeadStatus } from "@/lib/leads";

const styles: Record<ApplicationStatus, string> = {
  new: "bg-brand-50 text-brand-700 ring-brand-200",
  under_review: "bg-amber-50 text-amber-700 ring-amber-200",
  shortlisted: "bg-violet-50 text-violet-700 ring-violet-200",
  interview_scheduled: "bg-sky-50 text-sky-700 ring-sky-200",
  accepted: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  declined: "bg-rose-50 text-rose-700 ring-rose-200",
  waitlisted: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {STATUS_LABELS[status]}
    </span>
  );
}

const leadStyles: Record<LeadStatus, string> = {
  new: "bg-brand-50 text-brand-700 ring-brand-200",
  contacted: "bg-amber-50 text-amber-700 ring-amber-200",
  qualified: "bg-violet-50 text-violet-700 ring-violet-200",
  proposal_sent: "bg-sky-50 text-sky-700 ring-sky-200",
  won: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  lost: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${leadStyles[status]}`}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {LEAD_STATUS_LABELS[status]}
    </span>
  );
}

const projectStyles: Record<string, string> = {
  awaiting_deposit: "bg-amber-50 text-amber-700 ring-amber-200",
  scheduled: "bg-slate-100 text-slate-700 ring-slate-200",
  in_progress: "bg-brand-50 text-brand-700 ring-brand-200",
  internal_review: "bg-violet-50 text-violet-700 ring-violet-200",
  client_review: "bg-sky-50 text-sky-700 ring-sky-200",
  revision: "bg-orange-50 text-orange-700 ring-orange-200",
  awaiting_balance: "bg-amber-50 text-amber-700 ring-amber-200",
  released: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  on_hold: "bg-slate-100 text-slate-600 ring-slate-200",
};

/** Pass the label so client views can hide internal stages. */
export function ProjectStatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${projectStyles[status] ?? projectStyles.scheduled}`}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}

const accountStyles: Record<string, string> = {
  invited: "bg-amber-50 text-amber-700 ring-amber-200",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  disabled: "bg-slate-100 text-slate-500 ring-slate-200",
};

export function AccountBadge({ status }: { status: "invited" | "active" | "disabled" }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${accountStyles[status]}`}>
      {status === "invited" ? "Invite pending" : status}
    </span>
  );
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all" style={{ width: `${value}%` }} />
      </div>
      <span className="w-9 text-right text-xs font-semibold text-ink/60">{value}%</span>
    </div>
  );
}

/* ── Billing ── */

const tone = {
  blue: "bg-brand-50 text-brand-700 ring-brand-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-rose-50 text-rose-700 ring-rose-200",
  grey: "bg-slate-100 text-slate-600 ring-slate-200",
  sky: "bg-sky-50 text-sky-700 ring-sky-200",
};

function Pill({ t, label }: { t: keyof typeof tone; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tone[t]}`}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}

const quoteTone: Record<QuoteStatus, keyof typeof tone> = { draft: "grey", sent: "sky", accepted: "green", declined: "red", superseded: "grey", withdrawn: "grey" };
export function QuoteStatusBadge({ status, expired }: { status: QuoteStatus; expired?: boolean }) {
  return expired ? <Pill t="red" label="Expired" /> : <Pill t={quoteTone[status]} label={QUOTE_STATUS_LABELS[status]} />;
}

const invoiceTone: Record<InvoiceStatus, keyof typeof tone> = { unpaid: "amber", part_paid: "sky", paid: "green", void: "grey" };
export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return <Pill t={invoiceTone[status]} label={INVOICE_STATUS_LABELS[status]} />;
}

const paymentTone: Record<PaymentStatus, keyof typeof tone> = { pending: "grey", claimed: "amber", success: "green", failed: "red", rejected: "red" };
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Pill t={paymentTone[status]} label={PAYMENT_STATUS_LABELS[status]} />;
}
