import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import {
  APPLICATION_STATUSES,
  STATUS_LABELS,
  commonQuestions,
  getDepartment,
  type Question,
} from "@/lib/internship";
import type { AnswerValue } from "@/lib/validation";
import { formatDateTime, toLocalInput } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { SetupError } from "@/components/SetupError";
import type { Application, ApplicationNote } from "@/lib/db";
import { addNote, saveInterview, updateStatus } from "../../../actions";

export default async function ApplicationDetail({ params }: PageProps<"/admin/applications/[id]">) {
  const { id } = await params;
  let app: Application | null, notes: ApplicationNote[];
  try {
    app = await db.get(id);
    notes = app ? await db.listNotes(app.id) : [];
  } catch (error) {
    console.error("[mg] admin detail failed", error);
    return <SetupError error={error} />;
  }
  if (!app) notFound();
  const dept = getDepartment(app.department);
  const second = getDepartment(app.second_department);
  const waDigits = app.phone.replace(/[^\d]/g, "").replace(/^0/, "234");

  return (
    <div className="space-y-6">
      <Link href="/admin/applications" className="text-sm font-medium text-ink/55 hover:text-brand-700">← All applications</Link>

      {/* Header */}
      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-black/5">
        <div className={`h-2 bg-gradient-to-r ${dept?.accent}`} />
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">{app.full_name}</h1>
              <StatusBadge status={app.status} />
            </div>
            <p className="mt-1.5 text-ink/60">
              {dept?.name}
              {second && <span className="text-ink/45"> · 2nd preference: {second.name}</span>}
            </p>
            <p className="mt-1 font-mono text-xs text-ink/45">
              {app.reference} · submitted {formatDateTime(app.created_at)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`mailto:${app.email}?subject=${encodeURIComponent(`Your MG Creative internship application (${app.reference})`)}`} className={btnSecondary}>
              ✉ Email
            </a>
            <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noreferrer" className={btnSecondary}>
              WhatsApp
            </a>
          </div>
        </div>
        <dl className="grid border-t border-black/5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Email", app.email],
            ["Phone / WhatsApp", app.phone],
            ["Location", `${app.city}, ${app.state}`],
            ["Current status", app.current_status],
          ].map(([k, v]) => (
            <div key={k} className="border-b border-black/5 px-6 py-4 sm:px-8 lg:border-b-0 lg:border-r last:border-r-0">
              <dt className="text-xs uppercase tracking-wider text-ink/45">{k}</dt>
              <dd className="mt-1 text-sm font-medium text-ink [overflow-wrap:anywhere]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Answers */}
        <div className="space-y-6">
          <AnswerCard title={`${dept?.name} answers`} questions={dept?.questions ?? []} answers={app.department_answers} />
          <AnswerCard title="General answers" questions={commonQuestions} answers={app.common_answers} />
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Panel title="Status">
            <form action={updateStatus} className="space-y-3">
              <input type="hidden" name="id" value={app.id} />
              <select name="status" defaultValue={app.status} className={inputCls}>
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
              <button className={btnPrimary}>Update status</button>
            </form>
          </Panel>

          <Panel title="Interview">
            <form action={saveInterview} className="space-y-3">
              <input type="hidden" name="id" value={app.id} />
              <label className="block text-xs text-ink/55">
                Date & time (Lagos time)
                <input type="datetime-local" name="interview_at" defaultValue={toLocalInput(app.interview_at)} className={`${inputCls} mt-1`} />
              </label>
              {app.interview_at && (
                <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-800">Scheduled: {formatDateTime(app.interview_at)}</p>
              )}
              <button className={btnPrimary}>Save interview</button>
              <p className="text-xs text-ink/45">Clear the field and save to remove. Record the outcome in notes below.</p>
            </form>
          </Panel>

          <Panel title="Internal notes">
            <p className="-mt-2 mb-3 text-xs text-ink/45">Only visible to the recruitment team.</p>
            <form action={addNote} className="space-y-2">
              <input type="hidden" name="id" value={app.id} />
              <textarea name="body" rows={3} required placeholder="Add a note, interview feedback or assessment…" className={`${inputCls} resize-y`} />
              <div className="flex gap-2">
                <input name="author" placeholder="Your name" className={`${inputCls} flex-1`} />
                <button className="rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-600">Add</button>
              </div>
            </form>
            <ul className="mt-5 space-y-3">
              {notes.length === 0 && <li className="text-sm text-ink/40">No notes yet.</li>}
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-black/5">
                  <p className="whitespace-pre-line text-sm text-ink/85">{n.body}</p>
                  <p className="mt-2 text-xs text-ink/45">{n.author} · {formatDateTime(n.created_at)}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function AnswerCard({ title, questions, answers }: { title: string; questions: Question[]; answers: Record<string, AnswerValue> }) {
  return (
    <section className="rounded-3xl bg-white ring-1 ring-black/5">
      <h2 className="border-b border-black/5 px-6 py-4 font-display text-lg font-semibold text-brand-900 sm:px-8">{title}</h2>
      <dl className="divide-y divide-black/5">
        {questions.map((q) => (
          <div key={q.id} className="px-6 py-5 sm:px-8">
            <dt className="text-sm font-medium text-ink/55">{q.label}</dt>
            <dd className="mt-1.5 text-[15px] leading-relaxed text-ink">
              <Answer value={answers?.[q.id]} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Answer({ value }: { value: AnswerValue | undefined }) {
  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-ink/35">—</span>;
    return (
      <span className="flex flex-wrap gap-1.5">
        {value.map((v) => (
          <span key={v} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-sm font-medium text-brand-700">{v}</span>
        ))}
      </span>
    );
  }
  if (!value) return <span className="text-ink/35">Not provided</span>;
  // Turn links into clickable anchors.
  const parts = value.split(/(\s+)/);
  return (
    <span className="whitespace-pre-line [overflow-wrap:anywhere]">
      {parts.map((p, i) =>
        /^(https?:\/\/|www\.)\S+$|^[\w-]+(\.[\w-]+)+\/\S*$/i.test(p) ? (
          <a key={i} href={/^https?:\/\//i.test(p) ? p : `https://${p}`} target="_blank" rel="noreferrer noopener" className="font-medium text-brand-700 underline underline-offset-2">
            {p}
          </a>
        ) : (
          p
        ),
      )}
    </span>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
      <h2 className="mb-4 font-display text-base font-semibold text-brand-900">{title}</h2>
      {children}
    </section>
  );
}

const inputCls =
  "block w-full rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600";
const btnPrimary = "w-full rounded-xl bg-brand-700 py-2.5 text-sm font-semibold text-white hover:bg-brand-600";
const btnSecondary = "rounded-full px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50";
