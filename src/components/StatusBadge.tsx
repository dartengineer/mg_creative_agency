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
