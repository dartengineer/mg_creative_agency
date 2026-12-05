"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  approveVersion,
  commitFiles,
  createDeliverable,
  createTask,
  releaseDeliverable,
  requestChanges,
  submitVersion,
  type DeliveryState,
  type Ticket,
} from "@/lib/delivery-actions";
import { formatBytes } from "@/lib/delivery-labels";
import { useFormAction } from "../useFormAction";
import { fieldCls } from "../AccountForms";
import { uploadFile } from "./upload";

const btn = "rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60";
const btnGhost = "rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50 disabled:opacity-60";
const label = "block text-xs font-medium text-ink/60";

function Feedback({ state }: { state: DeliveryState }) {
  if (state?.error) return <p className="text-sm font-medium text-rose-600" role="alert">{state.error}</p>;
  if (state?.ok) return <p className="text-sm font-medium text-emerald-700" role="status">{state.ok}</p>;
  return null;
}

function Progress({ pct, name }: { pct: number; name: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-ink/60">
        <span className="truncate">{name}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Upload project files: clients → "from client"; team picks team-only or shared with client. */
export function FileUploader({ projectId, team, maxMb }: { projectId: string; team: boolean; maxMb: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<"internal" | "shared">("internal");
  const [busy, setBusy] = useState<{ name: string; pct: number } | null>(null);
  const [msg, setMsg] = useState<DeliveryState>(null);

  async function onFiles(list: FileList | null) {
    if (!list?.length) return;
    setMsg(null);
    const tickets: Ticket[] = [];
    try {
      for (const f of Array.from(list)) {
        setBusy({ name: f.name, pct: 0 });
        tickets.push(await uploadFile(projectId, "file", f, (pct) => setBusy({ name: f.name, pct })));
      }
      const res = await commitFiles({ projectId, kind, tickets });
      if ("error" in res && res.error) throw new Error(res.error);
      setMsg({ ok: `Uploaded ${tickets.length} file${tickets.length > 1 ? "s" : ""}.` });
      router.refresh();
    } catch (e) {
      setMsg({ error: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {team && (
          <select value={kind} onChange={(e) => setKind(e.target.value as "internal" | "shared")} aria-label="Who can see it" className="rounded-xl border-0 bg-slate-50 px-3 py-2 text-sm ring-1 ring-inset ring-black/10">
            <option value="internal">Team only</option>
            <option value="shared">Share with client</option>
          </select>
        )}
        <label className={`${btnGhost} cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {busy ? "Uploading…" : "Upload files"}
          <input ref={input} type="file" multiple className="sr-only" onChange={(e) => onFiles(e.target.files)} disabled={Boolean(busy)} />
        </label>
        <span className="text-xs text-ink/45">Up to {maxMb} MB each</span>
      </div>
      {busy && <Progress {...busy} />}
      <Feedback state={msg} />
    </div>
  );
}

/** Team: upload a new version (clean final + optional preview). */
export function VersionUploadForm({ projectId, deliverableId, videoAuto, maxMb }: { projectId: string; deliverableId: string; videoAuto: boolean; maxMb: number }) {
  const router = useRouter();
  const [final, setFinal] = useState<File | null>(null);
  const [preview, setPreview] = useState<File | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<{ name: string; pct: number } | null>(null);
  const [msg, setMsg] = useState<DeliveryState>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const kindOf = (f: File | null) => (!f ? null : f.type.startsWith("image/") && !/svg|photoshop/.test(f.type) ? "image" : f.type.startsWith("video/") ? "video" : "other");
  const fk = kindOf(final);
  const pk = kindOf(preview);
  const autoFromFinal = fk === "image" || (fk === "video" && videoAuto);
  const previewAuto = pk === "image" || (pk === "video" && videoAuto);
  const needsConfirm = Boolean(preview) && !previewAuto;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!final) return setMsg({ error: "Choose the final file." });
    if (needsConfirm && !confirmed) return setMsg({ error: "Tick the box to confirm the preview already has the MG watermark burned in." });
    setMsg(null);
    try {
      setBusy({ name: final.name, pct: 0 });
      const ft = await uploadFile(projectId, "final", final, (pct) => setBusy({ name: final.name, pct }));
      let pt: Ticket | null = null;
      if (preview) {
        setBusy({ name: preview.name, pct: 0 });
        pt = await uploadFile(projectId, "preview", preview, (pct) => setBusy({ name: preview.name, pct }));
      }
      setBusy({ name: "Creating watermarked preview…", pct: 100 });
      const res = await submitVersion({ deliverableId, note, final: ft, preview: pt, previewWatermarked: confirmed });
      if ("error" in res && res.error) throw new Error(res.error);
      setFinal(null);
      setPreview(null);
      setNote("");
      setConfirmed(false);
      formRef.current?.reset();
      setMsg({ ok: "Uploaded for internal review." + ("noPreview" in res && res.noPreview ? " Note: there's no preview, so the client can't review this version until you add one." : "") });
      router.refresh();
    } catch (err) {
      setMsg({ error: err instanceof Error ? err.message : "Upload failed." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-black/5">
      <label className={label}>
        Final file (clean original — stays private until released)
        <input type="file" required onChange={(e) => setFinal(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-700 file:ring-1 file:ring-black/10" />
      </label>
      {final && (
        <p className="text-xs text-ink/55">
          {formatBytes(final.size)} ·{" "}
          {autoFromFinal ? "✓ A watermarked preview will be created from it automatically." : "Add a preview the client can review (an image is watermarked automatically)."}
        </p>
      )}
      {final && (
        <label className={label}>
          Preview for the client {autoFromFinal ? "(optional — overrides the automatic one)" : ""}
          <input type="file" accept="image/*,video/*,application/pdf" onChange={(e) => setPreview(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-700 file:ring-1 file:ring-black/10" />
        </label>
      )}
      {needsConfirm && (
        <label className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 accent-brand-700" />
          {pk === "video"
            ? "This server can't watermark video. I confirm this preview video already has the MG watermark burned into the picture (exported from the editing software)."
            : "I confirm this preview already has the MG watermark burned in."}
        </label>
      )}
      <label className={label}>
        Note for the reviewer (optional)
        <input value={note} onChange={(e) => setNote(e.target.value)} className={fieldCls} placeholder="What changed in this version?" />
      </label>
      {busy && <Progress {...busy} />}
      <Feedback state={msg} />
      <button disabled={Boolean(busy)} className={btn}>{busy ? "Uploading…" : "Upload version"}</button>
      <p className="text-[11px] text-ink/40">Up to {maxMb} MB per file.</p>
    </form>
  );
}

export function NewDeliverableForm({ projectId }: { projectId: string }) {
  const [state, onSubmit, pending] = useFormAction(createDeliverable, null);
  return (
    <form key={state?.at ?? "f"} onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row">
      <input type="hidden" name="project_id" value={projectId} />
      <input name="title" required placeholder="New deliverable, e.g. Primary logo" className={`${fieldCls} mt-0 flex-1`} />
      <button disabled={pending} className={btn}>Add</button>
      {state?.error && <Feedback state={state} />}
    </form>
  );
}

/** Client: approve the preview or ask for changes (with optional reference files). */
export function ClientReview({ projectId, versionId, revisions }: { projectId: string; versionId: string; revisions: { included: number | null; used: number } }) {
  const [mode, setMode] = useState<"idle" | "changes">("idle");
  const [approveState, approve, approving] = useFormAction(approveVersion, null);
  const [changeState, change, changing] = useFormAction(requestChanges, null);
  const [attached, setAttached] = useState<{ id: string; name: string }[]>([]);
  const [busy, setBusy] = useState<{ name: string; pct: number } | null>(null);
  const [err, setErr] = useState("");

  if (approveState?.ok || changeState?.ok) {
    return <Feedback state={approveState?.ok ? approveState : changeState} />;
  }

  async function attach(list: FileList | null) {
    if (!list?.length) return;
    setErr("");
    try {
      for (const f of Array.from(list)) {
        setBusy({ name: f.name, pct: 0 });
        const t = await uploadFile(projectId, "file", f, (pct) => setBusy({ name: f.name, pct }));
        const res = await commitFiles({ projectId, kind: "client", tickets: [t], silent: true });
        if ("error" in res && res.error) throw new Error(res.error);
        setAttached((a) => [...a, { id: (res as { ids: string[] }).ids[0], name: f.name }]);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(null);
    }
  }

  const left = revisions.included === null ? null : revisions.included - revisions.used;
  return mode === "idle" ? (
    <div className="space-y-2">
      <form onSubmit={approve}>
        <input type="hidden" name="version_id" value={versionId} />
        <button disabled={approving} className={`${btn} w-full bg-emerald-600 hover:bg-emerald-500`}>{approving ? "Approving…" : "👍 Approve"}</button>
      </form>
      <button type="button" onClick={() => setMode("changes")} className={`${btnGhost} w-full`}>Request changes</button>
      <Feedback state={approveState} />
      {left !== null && <p className="text-center text-xs text-ink/45">{left > 0 ? `${left} of ${revisions.included} revision rounds left` : `All ${revisions.included} included revision rounds used — further changes may be quoted`}</p>}
    </div>
  ) : (
    <form onSubmit={change} className="space-y-3">
      <input type="hidden" name="version_id" value={versionId} />
      {attached.map((a) => <input key={a.id} type="hidden" name="attachment" value={a.id} />)}
      <label className={label}>
        What would you like changed?
        <textarea name="feedback" required rows={4} placeholder="Be as specific as you can — e.g. “Make the logo mark 20% bigger and try a warmer blue.”" className={`${fieldCls} resize-y`} />
      </label>
      <div className="space-y-2">
        <label className={`${btnGhost} inline-block cursor-pointer text-xs ${busy ? "pointer-events-none opacity-60" : ""}`}>
          📎 Attach reference files
          <input type="file" multiple className="sr-only" onChange={(e) => attach(e.target.files)} />
        </label>
        {attached.length > 0 && <p className="text-xs text-ink/60">Attached: {attached.map((a) => a.name).join(", ")}</p>}
        {busy && <Progress {...busy} />}
        {err && <p className="text-xs text-rose-600">{err}</p>}
      </div>
      <Feedback state={changeState} />
      <div className="flex gap-2">
        <button disabled={changing || Boolean(busy)} className={`${btn} flex-1`}>{changing ? "Sending…" : "Send feedback"}</button>
        <button type="button" onClick={() => setMode("idle")} className={btnGhost}>Cancel</button>
      </div>
    </form>
  );
}

/** Admin RELEASE control. The server re-checks everything; this just explains the state. */
export function ReleaseForm({ deliverableId, blockers, superAdmin }: { deliverableId: string; blockers: string[]; superAdmin: boolean }) {
  const [state, onSubmit, pending] = useFormAction(releaseDeliverable, null);
  const [override, setOverride] = useState(false);
  if (state?.ok) return <Feedback state={state} />;
  const blocked = blockers.length > 0;
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <input type="hidden" name="deliverable_id" value={deliverableId} />
      {blocked && (
        <ul className="space-y-1 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 ring-1 ring-amber-200">
          {blockers.map((b) => <li key={b}>• {b}</li>)}
        </ul>
      )}
      {blocked && superAdmin && !override && (
        <button type="button" onClick={() => setOverride(true)} className="text-xs font-semibold text-ink/50 underline hover:text-rose-600">
          Release anyway (Super Administrator override)…
        </button>
      )}
      {override && (
        <label className={label}>
          Reason for releasing before the checks pass (recorded in the audit log)
          <input name="override" required minLength={10} className={fieldCls} placeholder="e.g. Balance received in cash, receipt RCT…" />
        </label>
      )}
      <Feedback state={state} />
      <button disabled={pending || (blocked && !override)} className={`${btn} w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300`}>
        {pending ? "Releasing…" : "🔓 Release final file"}
      </button>
    </form>
  );
}

export function NewTaskForm({
  projectId,
  staff,
  deliverables,
}: {
  projectId: string;
  staff: { id: string; name: string }[];
  deliverables: { id: string; title: string }[];
}) {
  const [state, onSubmit, pending] = useFormAction(createTask, null);
  return (
    <form key={state?.at ?? "f"} onSubmit={onSubmit} className="grid gap-2 sm:grid-cols-2">
      <input type="hidden" name="project_id" value={projectId} />
      <input name="title" required placeholder="Task, e.g. Design 3 logo concepts" className={`${fieldCls} mt-0 sm:col-span-2`} />
      <select name="assignee_id" aria-label="Assign to" className={`${fieldCls} mt-0`}>
        <option value="">Unassigned</option>
        {staff.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
      <select name="priority" defaultValue="normal" aria-label="Priority" className={`${fieldCls} mt-0`}>
        <option value="low">Low priority</option>
        <option value="normal">Normal priority</option>
        <option value="high">High priority</option>
        <option value="urgent">Urgent</option>
      </select>
      <input name="due_date" type="date" aria-label="Due date" className={`${fieldCls} mt-0`} />
      <select name="deliverable_id" aria-label="Deliverable" className={`${fieldCls} mt-0`}>
        <option value="">No specific deliverable</option>
        {deliverables.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
      </select>
      <textarea name="description" rows={2} placeholder="Details (optional)" className={`${fieldCls} mt-0 resize-y sm:col-span-2`} />
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={pending} className={btn}>Add task</button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

/** Watermarked preview viewer. Right-click/save is discouraged; the watermark is the real protection. */
export function PreviewMedia({ src, type, title }: { src: string; type: "image" | "video" | "pdf"; title: string }) {
  const block = (e: React.SyntheticEvent) => e.preventDefault();
  if (type === "image")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={`${title} — watermarked preview`} onContextMenu={block} onDragStart={block} className="mx-auto max-h-[70vh] w-auto rounded-xl bg-slate-100 object-contain" />;
  if (type === "video")
    return <video src={src} controls controlsList="nodownload noplaybackrate" disablePictureInPicture onContextMenu={block} className="mx-auto max-h-[70vh] w-full rounded-xl bg-black" preload="metadata" />;
  return (
    <a href={src} target="_blank" className={`${btnGhost} inline-block`}>
      Open PDF preview
    </a>
  );
}
