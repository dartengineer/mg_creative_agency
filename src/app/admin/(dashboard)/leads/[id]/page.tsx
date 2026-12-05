import Link from "next/link";
import { notFound } from "next/navigation";
import { leadsDb, type Lead, type LeadNote } from "@/lib/db";
import { LEAD_STATUSES, LEAD_STATUS_LABELS } from "@/lib/leads";
import { getService } from "@/lib/site";
import { formatDateTime } from "@/lib/format";
import { LeadStatusBadge } from "@/components/StatusBadge";
import { SetupError } from "@/components/SetupError";
import { Linkify } from "@/components/Linkify";
import { addLeadNote, updateLeadStatus } from "../../../actions";

export default async function LeadDetail({ params }: PageProps<"/admin/leads/[id]">) {
  const { id } = await params;
  let lead: Lead | null, notes: LeadNote[];
  try {
    lead = await leadsDb.get(id);
    notes = lead ? await leadsDb.listNotes(lead.id) : [];
  } catch (error) {
    console.error("[mg] lead detail failed", error);
    return <SetupError error={error} />;
  }
  if (!lead) notFound();

  const wa = lead.phone.replace(/[^\d]/g, "").replace(/^0/, "234");
  const subject = lead.type === "project" ? `Your project brief (${lead.reference})` : `Re: ${lead.subject} (${lead.reference})`;

  const rows: [string, React.ReactNode][] =
    lead.type === "project"
      ? [
          ["Services", lead.services.map((s) => getService(s)?.name ?? s).join(", ")],
          ["Budget", lead.budget || "Prefer not to say"],
          ["Timeline", lead.timeline],
          ["Hard deadline", lead.deadline ? formatDateTime(`${lead.deadline}T12:00:00Z`, false) : "None"],
          ["Project description", <Linkify key="m" text={lead.message} />],
          ["References & links", <Linkify key="r" text={lead.reference_links} />],
          ["Heard about us via", lead.source || "—"],
        ]
      : [
          ["Subject", lead.subject],
          ["Message", <Linkify key="m" text={lead.message} />],
        ];

  return (
    <div className="space-y-6">
      <Link href="/admin/leads" className="text-sm font-medium text-ink/55 hover:text-brand-700">← All leads</Link>

      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-black/5">
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">{lead.name}</h1>
              <LeadStatusBadge status={lead.status} />
            </div>
            <p className="mt-1.5 text-ink/60">
              {lead.type === "project" ? "Project brief" : "Contact message"}
              {lead.company && ` · ${lead.company}`}
            </p>
            <p className="mt-1 font-mono text-xs text-ink/45">{lead.reference} · received {formatDateTime(lead.created_at)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`mailto:${lead.email}?subject=${encodeURIComponent(subject)}`} className={btnSecondary}>✉ Email</a>
            {lead.phone && <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className={btnSecondary}>WhatsApp</a>}
          </div>
        </div>
        <dl className="grid border-t border-black/5 sm:grid-cols-3">
          {[
            ["Email", lead.email],
            ["Phone / WhatsApp", lead.phone || "—"],
            ["Company", lead.company || "—"],
          ].map(([k, v]) => (
            <div key={k} className="border-b border-black/5 px-6 py-4 sm:border-b-0 sm:border-r sm:px-8 last:border-r-0">
              <dt className="text-xs uppercase tracking-wider text-ink/45">{k}</dt>
              <dd className="mt-1 text-sm font-medium text-ink [overflow-wrap:anywhere]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-3xl bg-white ring-1 ring-black/5">
          <h2 className="border-b border-black/5 px-6 py-4 font-display text-lg font-semibold text-brand-900 sm:px-8">
            {lead.type === "project" ? "Brief" : "Message"}
          </h2>
          <dl className="divide-y divide-black/5">
            {rows.map(([k, v]) => (
              <div key={k} className="px-6 py-5 sm:px-8">
                <dt className="text-sm font-medium text-ink/55">{k}</dt>
                <dd className="mt-1.5 text-[15px] leading-relaxed text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="mb-4 font-display text-base font-semibold text-brand-900">Stage</h2>
            <form action={updateLeadStatus} className="space-y-3">
              <input type="hidden" name="id" value={lead.id} />
              <select name="status" defaultValue={lead.status} className={inputCls}>
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>{LEAD_STATUS_LABELS[s]}</option>
                ))}
              </select>
              <button className={btnPrimary}>Update stage</button>
            </form>
            <p className="mt-3 text-xs text-ink/45">Quotations and converting leads into client projects arrive in the next phase.</p>
          </section>

          <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
            <h2 className="font-display text-base font-semibold text-brand-900">Follow-ups & notes</h2>
            <p className="mb-3 mt-1 text-xs text-ink/45">Internal only — record calls, follow-ups and decisions.</p>
            <form action={addLeadNote} className="space-y-2">
              <input type="hidden" name="id" value={lead.id} />
              <textarea name="body" rows={3} required placeholder="e.g. Called on WhatsApp — sending proposal Friday" className={`${inputCls} resize-y`} />
              <div className="flex gap-2">
                <input name="author" placeholder="Your name" className={`${inputCls} flex-1`} />
                <button className="rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-600">Add</button>
              </div>
            </form>
            <ul className="mt-5 space-y-3">
              {notes.length === 0 && <li className="text-sm text-ink/40">No notes yet.</li>}
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-black/5">
                  <p className="whitespace-pre-line text-sm text-ink/85 [overflow-wrap:anywhere]">{n.body}</p>
                  <p className="mt-2 text-xs text-ink/45">{n.author} · {formatDateTime(n.created_at)}</p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

const inputCls =
  "block w-full rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600";
const btnPrimary = "w-full rounded-xl bg-brand-700 py-2.5 text-sm font-semibold text-white hover:bg-brand-600";
const btnSecondary = "rounded-full px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50";
