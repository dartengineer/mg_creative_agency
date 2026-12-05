import {
  DELIVERABLE_STATUS_LABELS,
  FILE_KIND_LABELS,
  REVIEW_STATUS_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  clientCanSeeVersion,
  clientDeliverableLabel,
  deliverables,
  files,
  formatBytes,
  releaseGate,
  revisionAllowance,
  tasks,
  versions,
  type Deliverable,
  type DeliverableVersion,
  type Task,
  canLead,
} from "@/lib/delivery";
import { deleteFile, deleteTask, returnVersion, sendVersionToClient, setTaskStatus } from "@/lib/delivery-actions";
import { formatDateTime, isoDay } from "@/lib/format";
import type { Project } from "@/lib/projects";
import { MAX_UPLOAD_MB } from "@/lib/storage";
import { isManager, users, type SafeUser } from "@/lib/users";
import { videoProcessingAvailable } from "@/lib/watermark";
import { ClientReview, FileUploader, NewDeliverableForm, NewTaskForm, PreviewMedia, ReleaseForm, VersionUploadForm } from "./DeliveryForms";

const card = "rounded-3xl bg-white ring-1 ring-black/5";
const h2 = "font-display text-lg font-semibold text-brand-900";
const input = "block w-full rounded-xl border-0 bg-white px-3 py-2 text-sm ring-1 ring-inset ring-black/10 focus:outline-none focus:ring-2 focus:ring-brand-600";

const dTone: Record<string, string> = {
  in_progress: "bg-slate-100 text-slate-700 ring-slate-200",
  internal_review: "bg-violet-50 text-violet-700 ring-violet-200",
  client_review: "bg-sky-50 text-sky-700 ring-sky-200",
  changes_requested: "bg-orange-50 text-orange-700 ring-orange-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  released: "bg-emerald-600 text-white ring-emerald-600",
};
function Pill({ status, label }: { status: string; label: string }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${dTone[status] ?? dTone.in_progress}`}>{label}</span>;
}

const latestOf = (vs: DeliverableVersion[], d: Deliverable) => vs.find((v) => v.deliverable_id === d.id && v.version === d.current_version) ?? null;

/* ───────────────────────── Admin / team ───────────────────────── */

export async function TeamDeliverables({ project, me }: { project: Project; me: SafeUser }) {
  const [ds, vs, gate, revs] = await Promise.all([
    deliverables.find({ project_id: project.id }, { order: "created_at" }),
    versions.find({ project_id: project.id }, { order: "version", desc: true }),
    releaseGate(project),
    revisionAllowance(project.id),
  ]);
  const manager = isManager(me);
  const reviewer = await canLead(me, project);
  const videoAuto = videoProcessingAvailable();

  return (
    <section className={card} id="deliverables">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-6 py-4">
        <h2 className={h2}>Deliverables</h2>
        {revs.included !== null && <span className="text-xs text-ink/50">Client revisions used: {revs.used} of {revs.included}</span>}
      </div>
      {ds.length === 0 && <p className="px-6 py-6 text-sm text-ink/45">No deliverables yet. Add one for each thing the client receives (e.g. “Primary logo”, “Launch video”).</p>}
      <ul className="divide-y divide-black/5">
        {ds.map((d) => {
          const latest = latestOf(vs, d);
          const history = vs.filter((v) => v.deliverable_id === d.id);
          const blockers = [
            ...(d.status !== "approved" ? [latest ? "The client hasn't approved the latest version yet." : "No version uploaded yet."] : []),
            ...(!gate.ok ? [gate.reason] : []),
          ];
          return (
            <li key={d.id} className="space-y-4 px-6 py-5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-semibold text-ink">{d.title}</h3>
                <Pill status={d.status} label={DELIVERABLE_STATUS_LABELS[d.status]} />
                {latest && <span className="text-xs text-ink/45">v{latest.version} · {latest.final_name} · {formatBytes(latest.final_size)}</span>}
              </div>

              {latest?.preview_path && latest.preview_type !== "none" && (
                <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-black/5">
                  <PreviewMedia src={`/files/preview/${latest.id}`} type={latest.preview_type} title={d.title} />
                  <p className="mt-2 text-center text-[11px] text-ink/45">
                    Client preview · watermark {latest.watermark === "auto" ? "burned in by the platform" : "added by the agency"}
                  </p>
                </div>
              )}

              {latest?.review_status === "submitted" && reviewer && (
                <div className="grid gap-3 rounded-2xl bg-violet-50 p-4 ring-1 ring-violet-200 sm:grid-cols-2">
                  <form action={sendVersionToClient} className="space-y-2">
                    <input type="hidden" name="version_id" value={latest.id} />
                    <input name="note" placeholder="Message to the client (optional)" className={input} />
                    <button disabled={!latest.preview_path} className="w-full rounded-xl bg-brand-700 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50">
                      Approve internally & send to client
                    </button>
                    {!latest.preview_path && <p className="text-xs text-rose-600">Upload a preview first — the client can only see previews.</p>}
                  </form>
                  <form action={returnVersion} className="space-y-2">
                    <input type="hidden" name="version_id" value={latest.id} />
                    <input name="note" placeholder="What needs fixing?" className={input} />
                    <button className="w-full rounded-xl py-2 text-sm font-semibold text-violet-800 ring-1 ring-violet-300 hover:bg-violet-100">Return to the team</button>
                  </form>
                </div>
              )}

              {d.status === "released" ? (
                <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
                  🔓 Released {formatDateTime(d.released_at)} by {d.released_by}
                  {d.release_note && <> — override: “{d.release_note}”</>}
                </p>
              ) : (
                manager && latest && (
                  <details className="group rounded-2xl ring-1 ring-black/5" open={d.status === "approved"}>
                    <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-brand-900">Release final file {d.status === "approved" && gate.ok ? "✓ ready" : ""}</summary>
                    <div className="px-4 pb-4">
                      <ReleaseForm deliverableId={d.id} blockers={blockers} superAdmin={me.role === "super_admin"} />
                    </div>
                  </details>
                )
              )}

              {d.status !== "released" && (
                <details className="group">
                  <summary className="cursor-pointer list-none text-sm font-semibold text-brand-700 hover:underline">
                    {latest ? "+ Upload a new version" : "+ Upload the first version"}
                  </summary>
                  <div className="mt-3">
                    <VersionUploadForm projectId={project.id} deliverableId={d.id} videoAuto={videoAuto} maxMb={MAX_UPLOAD_MB} />
                  </div>
                </details>
              )}

              {history.length > 0 && (
                <details>
                  <summary className="cursor-pointer list-none text-xs font-semibold text-ink/50 hover:text-ink">Version history ({history.length})</summary>
                  <ol className="mt-2 space-y-2">
                    {history.map((v) => (
                      <li key={v.id} className="rounded-xl bg-slate-50 px-4 py-3 text-sm ring-1 ring-black/5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <b>v{v.version}</b>
                          <span className="text-xs text-ink/55">{v.uploaded_by} · {formatDateTime(v.created_at)}</span>
                          <span className="text-xs font-medium text-ink/70">{REVIEW_STATUS_LABELS[v.review_status]}</span>
                          <a href={`/files/final/${v.id}`} className="ml-auto text-xs font-semibold text-brand-700 hover:underline">Final ↓</a>
                          {v.preview_path && <a href={`/files/preview/${v.id}`} target="_blank" className="text-xs font-semibold text-brand-700 hover:underline">Preview</a>}
                        </div>
                        {v.note && <p className="mt-1 text-xs text-ink/60">Note: {v.note}</p>}
                        {v.review_note && <p className="mt-1 text-xs text-violet-700">Reviewer: {v.review_note}</p>}
                        {v.client_feedback && <p className="mt-1 text-xs text-orange-700">Client: “{v.client_feedback}”</p>}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </li>
          );
        })}
      </ul>
      {reviewer && (
        <div className="border-t border-black/5 px-6 py-4">
          <NewDeliverableForm projectId={project.id} />
        </div>
      )}
    </section>
  );
}

const prioTone: Record<string, string> = { low: "text-ink/40", normal: "text-ink/55", high: "text-orange-600", urgent: "text-rose-600 font-bold" };

export function TaskRow({ t, me, assignee, project, lead = false }: { t: Task; me: SafeUser; assignee?: string; project?: string; lead?: boolean }) {
  const overdue = t.status !== "done" && t.due_date && t.due_date < isoDay();
  const canMove = lead || t.assignee_id === me.id;
  return (
    <li className="flex flex-wrap items-center gap-3 px-6 py-3">
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${t.status === "done" ? "text-ink/40 line-through" : "text-ink"}`}>{t.title}</p>
        <p className="text-xs text-ink/50">
          {project && <>{project} · </>}
          {assignee ?? "Unassigned"} · <span className={prioTone[t.priority]}>{TASK_PRIORITY_LABELS[t.priority]}</span>
          {t.due_date && <span className={overdue ? "font-semibold text-rose-600" : ""}> · due {formatDateTime(`${t.due_date}T12:00:00Z`, false)}{overdue ? " (overdue)" : ""}</span>}
        </p>
        {t.description && <p className="mt-0.5 text-xs text-ink/55">{t.description}</p>}
      </div>
      {canMove ? (
        <form action={setTaskStatus} className="flex items-center gap-1">
          <input type="hidden" name="task_id" value={t.id} />
          <select name="status" defaultValue={t.status} aria-label="Task status" className="rounded-lg border-0 bg-slate-50 px-2 py-1.5 text-xs ring-1 ring-inset ring-black/10">
            {Object.entries(TASK_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button className="rounded-lg px-2 py-1.5 text-xs font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50">Save</button>
        </form>
      ) : (
        <span className="text-xs font-medium text-ink/55">{TASK_STATUS_LABELS[t.status]}</span>
      )}
      {lead && (
        <form action={deleteTask}>
          <input type="hidden" name="task_id" value={t.id} />
          <button aria-label="Delete task" className="px-1 text-ink/30 hover:text-rose-600">×</button>
        </form>
      )}
    </li>
  );
}

export async function TeamTasks({ project, me, team }: { project: Project; me: SafeUser; team: { id: string; name: string }[] }) {
  const [list, ds, people] = await Promise.all([
    tasks.find({ project_id: project.id }, { order: "created_at" }),
    deliverables.find({ project_id: project.id }, { order: "created_at" }),
    users.find({}),
  ]);
  const name = new Map(people.map((u) => [u.id, u.name]));
  const lead = await canLead(me, project);
  const open = list.filter((t) => t.status !== "done");
  const done = list.filter((t) => t.status === "done");
  return (
    <section className={card}>
      <div className="flex items-center justify-between border-b border-black/5 px-6 py-4">
        <h2 className={h2}>Tasks</h2>
        <span className="text-xs text-ink/50">{open.length} open · {done.length} done</span>
      </div>
      <ul className="divide-y divide-black/5">
        {list.length === 0 && <li className="px-6 py-6 text-sm text-ink/45">No tasks yet.</li>}
        {[...open, ...done].map((t) => <TaskRow key={t.id} t={t} me={me} lead={lead} assignee={t.assignee_id ? name.get(t.assignee_id) : undefined} />)}
      </ul>
      {lead && (
        <div className="border-t border-black/5 px-6 py-4">
          <NewTaskForm projectId={project.id} staff={team} deliverables={ds.map((d) => ({ id: d.id, title: d.title }))} />
        </div>
      )}
    </section>
  );
}

export async function FilesPanel({ project, me }: { project: Project; me: SafeUser }) {
  const all = await files.find({ project_id: project.id }, { order: "created_at", desc: true });
  const client = me.role === "client";
  const shown = client ? all.filter((f) => f.kind !== "internal") : all;
  return (
    <section className={card} id="files">
      <div className="border-b border-black/5 px-6 py-4">
        <h2 className={h2}>Files</h2>
        <p className="text-xs text-ink/45">{client ? "Briefs, references and documents shared on this project." : "References from the client, documents shared with them, and team-only working files."}</p>
      </div>
      <ul className="divide-y divide-black/5">
        {shown.length === 0 && <li className="px-6 py-5 text-sm text-ink/45">No files yet.</li>}
        {shown.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center gap-3 px-6 py-3 text-sm">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-[10px] font-bold uppercase text-ink/55">{f.name.split(".").pop()?.slice(0, 4)}</span>
            <div className="min-w-0 flex-1">
              <a href={`/files/file/${f.id}`} className="block truncate font-medium text-brand-700 hover:underline">{f.name}</a>
              <p className="text-xs text-ink/45">
                {formatBytes(f.size)} · {f.uploaded_by} · {formatDateTime(f.created_at)}
                {f.version_id && " · feedback attachment"}
              </p>
            </div>
            {!client && <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${f.kind === "internal" ? "bg-amber-100 text-amber-800" : f.kind === "shared" ? "bg-sky-100 text-sky-800" : "bg-slate-100 text-slate-600"}`}>{FILE_KIND_LABELS[f.kind]}</span>}
            {(isManager(me) || f.uploaded_by_id === me.id) && (
              <form action={deleteFile}>
                <input type="hidden" name="file_id" value={f.id} />
                <button aria-label={`Delete ${f.name}`} className="px-1 text-ink/30 hover:text-rose-600">×</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <div className="border-t border-black/5 px-6 py-4">
        <FileUploader projectId={project.id} team={!client} maxMb={MAX_UPLOAD_MB} />
      </div>
    </section>
  );
}

/* ───────────────────────── Client portal ───────────────────────── */

export async function ClientDeliverables({ project }: { project: Project }) {
  const [ds, vs, revs] = await Promise.all([
    deliverables.find({ project_id: project.id }, { order: "created_at" }),
    versions.find({ project_id: project.id }, { order: "version", desc: true }),
    revisionAllowance(project.id),
  ]);
  if (ds.length === 0) return null;
  return (
    <section className={card} id="deliverables">
      <div className="border-b border-black/5 px-6 py-4">
        <h2 className={h2}>Deliverables</h2>
        <p className="text-xs text-ink/45">Previews are watermarked. Your clean final files unlock here once the work is approved and the balance is confirmed.</p>
      </div>
      <ul className="divide-y divide-black/5">
        {ds.map((d) => {
          const visible = vs.filter((v) => v.deliverable_id === d.id && clientCanSeeVersion(v));
          const shown = visible[0] ?? null;
          const current = shown && shown.version === d.current_version;
          return (
            <li key={d.id} className="space-y-4 px-6 py-5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-semibold text-ink">{d.title}</h3>
                <Pill status={d.status === "internal_review" ? "in_progress" : d.status} label={clientDeliverableLabel(d.status)} />
                {shown && <span className="text-xs text-ink/45">Version {shown.version}</span>}
              </div>
              {!shown ? (
                <p className="text-sm text-ink/50">The team is working on this. You&apos;ll get a message when a preview is ready.</p>
              ) : (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
                  <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-black/5">
                    {shown.preview_type !== "none" && <PreviewMedia src={`/files/preview/${shown.id}`} type={shown.preview_type} title={d.title} />}
                  </div>
                  <div className="space-y-3">
                    {d.status === "released" ? (
                      <>
                        <a href={`/files/final/${shown.id}`} className="block rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-emerald-500">
                          ⬇ Download final file
                        </a>
                        <p className="text-center text-xs text-ink/50">{shown.final_name} · {formatBytes(shown.final_size)}</p>
                      </>
                    ) : current && shown.review_status === "sent" ? (
                      <ClientReview projectId={project.id} versionId={shown.id} revisions={revs} />
                    ) : d.status === "approved" ? (
                      <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
                        You approved this. Your clean final file will be released here once any balance has been confirmed.
                      </p>
                    ) : (
                      <p className="rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-800 ring-1 ring-orange-200">Thanks for your feedback — the team is working on the next version.</p>
                    )}
                    {visible.some((v) => v.client_feedback) && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-ink/45">Your feedback</p>
                        {visible.filter((v) => v.client_feedback).map((v) => (
                          <p key={v.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-ink/70">v{v.version}: “{v.client_feedback}”</p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
