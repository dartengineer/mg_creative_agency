"use server";

import { randomUUID } from "crypto";
import path from "path";
import { revalidatePath } from "next/cache";
import { requireManager, requireStaff, requireUser, signToken } from "./auth";
import { postUpdate } from "./billing";
import {
  ALLOWED_EXT,
  deliverables,
  files,
  isManagerOrMember,
  canLead,
  releaseGate,
  revisionAllowance,
  tasks,
  versions,
  type DeliverableVersion,
  type FileKind,
  type PreviewType,
  type TaskPriority,
  type TaskStatus,
} from "./delivery";
import { getProjectFor, logEvent, members, messages, projects, type Project } from "./projects";
import { siteUrl } from "./site-url";
import { MAX_UPLOAD_MB, safeName, storage } from "./storage";
import { isManager, isStaff, users, type SafeUser } from "./users";
import { videoProcessingAvailable, watermarkImage, watermarkVideo } from "./watermark";

export type DeliveryState = { error?: string; ok?: string; at?: number } | null;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const s = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

function refresh(projectId: string) {
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath(`/portal/projects/${projectId}`);
  revalidatePath("/admin/tasks");
}

async function internalNote(projectId: string, me: SafeUser, body: string) {
  await messages.insert({
    id: randomUUID(),
    project_id: projectId,
    sender_id: me.id,
    sender_name: me.name,
    sender_role: me.role,
    body,
    internal: true,
    created_at: new Date().toISOString(),
  });
}

/* ───────────────────────── Uploads ───────────────────────── */

export type Purpose = "file" | "final" | "preview";
export type Ticket = { path: string; name: string; mime: string; size: number; exp: number; sig: string };

const ticketSig = (t: Omit<Ticket, "sig">, userId: string) => signToken("upload", `${t.path}|${t.name}|${t.mime}|${t.size}|${t.exp}|${userId}`);

/**
 * Step 1 of an upload: checks permission, type and size, then returns a one-time URL
 * the browser PUTs the file to directly, plus a signed ticket to register it afterwards.
 */
export async function prepareUpload(input: { projectId: string; purpose: Purpose; name: string; size: number; mime: string }) {
  const me = await requireUser();
  const project = await getProjectFor(me, input.projectId);
  if (!project) return { error: "Project not found." };
  if (input.purpose !== "file" && !isStaff(me)) return { error: "Not allowed." };
  const ext = path.extname(input.name).slice(1).toLowerCase();
  if (!ALLOWED_EXT.includes(ext)) return { error: `“.${ext || "?"}” files aren't accepted. Zip it first if needed.` };
  if (!(input.size > 0)) return { error: "That file is empty." };
  if (input.size > MAX_UPLOAD_MB * 1024 * 1024) return { error: `Files can be up to ${MAX_UPLOAD_MB} MB.` };
  const folder = input.purpose === "file" ? "files" : input.purpose === "final" ? "finals" : "uploads";
  const name = String(input.name).slice(0, 200);
  const mime = String(input.mime || "application/octet-stream").slice(0, 100);
  const p = `projects/${project.id}/${folder}/${randomUUID()}-${safeName(name)}`;
  try {
    const target = await storage.uploadTarget(p, mime);
    const t = { path: p, name, mime, size: input.size, exp: Math.floor(Date.now() / 1000) + 3 * 60 * 60 };
    return { target, ticket: { ...t, sig: ticketSig(t, me.id) } as Ticket };
  } catch (error) {
    console.error("[mg] prepare upload failed", error);
    return { error: error instanceof Error ? error.message : "Upload couldn't start." };
  }
}

/** Step 2: proves the file was uploaded by this user for this project, with the declared size. */
async function redeem(me: SafeUser, project: Project, t: Ticket | null | undefined) {
  if (!t) return null;
  if (t.exp < Date.now() / 1000 || t.sig !== ticketSig(t, me.id)) return null;
  if (!t.path.startsWith(`projects/${project.id}/`)) return null;
  const st = await storage.stat(t.path);
  if (!st || (st.size && st.size !== t.size)) return null;
  return t;
}

/** Registers uploaded project files (client references, shared documents, team files). */
export async function commitFiles(input: { projectId: string; kind: FileKind; note?: string; tickets: Ticket[]; silent?: boolean }) {
  const me = await requireUser();
  const project = await getProjectFor(me, input.projectId);
  if (!project) return { error: "Project not found." };
  const kind: FileKind = me.role === "client" ? "client" : input.kind === "shared" ? "shared" : "internal";
  const saved: string[] = [];
  for (const raw of input.tickets.slice(0, 20)) {
    const t = await redeem(me, project, raw);
    if (!t) return { error: `“${raw?.name}” didn't finish uploading. Please try again.` };
    const id = randomUUID();
    await files.insert({
      id,
      project_id: project.id,
      kind,
      name: t.name,
      mime: t.mime,
      size: t.size,
      path: t.path,
      note: String(input.note ?? "").slice(0, 300),
      version_id: null,
      uploaded_by: me.name,
      uploaded_by_id: me.id,
      uploader_role: me.role,
      created_at: new Date().toISOString(),
    });
    saved.push(id);
  }
  if (saved.length && !input.silent) {
    const what = `${saved.length} file${saved.length > 1 ? "s" : ""}`;
    await logEvent(project.id, me.name, `Uploaded ${what} (${kind === "internal" ? "team only" : kind === "shared" ? "shared with client" : "from client"})`);
    if (kind === "shared") await postUpdate(project, me, `📎 Shared ${what} with you: ${input.tickets.map((t) => t.name).join(", ")}`);
    if (kind === "client") await postUpdate(project, me, `📎 I've uploaded ${what}: ${input.tickets.map((t) => t.name).join(", ")}`);
  }
  refresh(project.id);
  return { ids: saved };
}

export async function deleteFile(fd: FormData) {
  const me = await requireUser();
  const f = await files.get(s(fd, "file_id", 60));
  if (!f) return;
  const project = await getProjectFor(me, f.project_id);
  if (!project) return;
  // Uploaders can remove their own files; managers can remove any.
  if (!isManager(me) && f.uploaded_by_id !== me.id) return;
  await files.remove({ id: f.id });
  await storage.remove([f.path]);
  await logEvent(project.id, me.name, `File removed: ${f.name}`);
  refresh(project.id);
}

/* ───────────────────────── Deliverables ───────────────────────── */

export async function createDeliverable(_prev: DeliveryState, fd: FormData): Promise<DeliveryState> {
  const me = await requireStaff();
  const project = await projects.get(s(fd, "project_id", 60));
  if (!project || !(await canLead(me, project))) return { error: "Not allowed." };
  const title = s(fd, "title", 160);
  if (title.length < 2) return { error: "Name the deliverable, e.g. “Primary logo”." };
  const now = new Date().toISOString();
  await deliverables.insert({
    id: randomUUID(),
    project_id: project.id,
    title,
    description: s(fd, "description", 1000),
    status: "in_progress",
    current_version: 0,
    created_by: me.name,
    created_at: now,
    updated_at: now,
    released_at: null,
    released_by: null,
    release_note: null,
  });
  await logEvent(project.id, me.name, `Deliverable added: ${title}`);
  refresh(project.id);
  return { ok: "Added.", at: Date.now() };
}

const isImage = (mime: string, name: string) => /^image\/(jpeg|png|webp|gif|tiff|avif|heic|heif)$/.test(mime) || /\.(jpe?g|png|webp|gif|tiff?|avif|heic)$/i.test(name);
const isVideo = (mime: string, name: string) => mime.startsWith("video/") || /\.(mp4|mov|m4v|webm|avi|mkv)$/i.test(name);
const isPdf = (mime: string, name: string) => mime === "application/pdf" || /\.pdf$/i.test(name);

/**
 * Team member uploads a new version: the clean final (kept private) and, where the
 * server can't make one itself, a watermarked preview for the client.
 */
export async function submitVersion(input: { deliverableId: string; note: string; final: Ticket; preview?: Ticket | null; previewWatermarked?: boolean }) {
  const me = await requireUser();
  if (!isStaff(me)) return { error: "Not allowed." };
  const d = await deliverables.get(input.deliverableId);
  if (!d) return { error: "Deliverable not found." };
  const project = await getProjectFor(me, d.project_id);
  if (!project || !(await isManagerOrMember(me, project))) return { error: "Not allowed." };
  if (d.status === "released") return { error: "This deliverable has already been released." };

  const final = await redeem(me, project, input.final);
  if (!final) return { error: "The final file didn't finish uploading. Please try again." };
  const rawPreview = input.preview ? await redeem(me, project, input.preview) : null;
  if (input.preview && !rawPreview) return { error: "The preview file didn't finish uploading. Please try again." };

  const label = project.reference;
  let preview: { path: string; mime: string; type: PreviewType; watermark: DeliverableVersion["watermark"] } | null = null;
  try {
    // Source for an automatic preview: the separate preview upload, else the final itself.
    const src = rawPreview ?? final;
    if (isImage(src.mime, src.name)) {
      const out = await watermarkImage(await storage.read(src.path), label);
      const p = `projects/${project.id}/previews/${randomUUID()}.jpg`;
      await storage.write(p, out.data, out.mime);
      preview = { path: p, mime: out.mime, type: "image", watermark: "auto" };
    } else if (isVideo(src.mime, src.name) && videoProcessingAvailable()) {
      const out = await watermarkVideo(await storage.read(src.path), label);
      const p = `projects/${project.id}/previews/${randomUUID()}.mp4`;
      await storage.write(p, out.data, out.mime);
      preview = { path: p, mime: out.mime, type: "video", watermark: "auto" };
    } else if (rawPreview) {
      // Can't watermark this type here (e.g. video on Vercel, or a PDF): the uploader confirms it already is.
      if (!input.previewWatermarked) return { error: "Please confirm the preview already has the MG watermark burned in." };
      const type: PreviewType = isVideo(rawPreview.mime, rawPreview.name) ? "video" : isPdf(rawPreview.mime, rawPreview.name) ? "pdf" : "none";
      if (type === "none") return { error: "Previews must be an image, a video or a PDF." };
      preview = { path: rawPreview.path, mime: rawPreview.mime, type, watermark: "agency" };
    }
  } catch (error) {
    console.error("[mg] preview processing failed", error);
    return { error: "We couldn't create a watermarked preview from that file. Upload a preview image or video instead." };
  }
  // An unwatermarked preview source we processed ourselves is no longer needed.
  if (rawPreview && preview && preview.path !== rawPreview.path) await storage.remove([rawPreview.path]);

  const version = d.current_version + 1;
  const now = new Date().toISOString();
  await versions.insert({
    id: randomUUID(),
    deliverable_id: d.id,
    project_id: project.id,
    version,
    note: String(input.note ?? "").slice(0, 2000),
    uploaded_by: me.name,
    uploaded_by_id: me.id,
    created_at: now,
    final_path: final.path,
    final_name: final.name,
    final_mime: final.mime,
    final_size: final.size,
    preview_path: preview?.path ?? null,
    preview_mime: preview?.mime ?? null,
    preview_type: preview?.type ?? "none",
    watermark: preview?.watermark ?? "none",
    review_status: "submitted",
    review_note: "",
    sent_at: null,
    client_feedback: "",
    responded_at: null,
  });
  await deliverables.update(d.id, { current_version: version, status: "internal_review", updated_at: now });
  await logEvent(project.id, me.name, `${d.title} v${version} uploaded for internal review (${final.name})`);
  await internalNote(project.id, me, `📤 ${d.title} v${version} is ready for internal review.${input.note ? `\n${input.note}` : ""}`);
  refresh(project.id);
  return { ok: true, noPreview: !preview };
}

async function versionForManager(fd: FormData) {
  const me = await requireStaff();
  const v = await versions.get(s(fd, "version_id", 60));
  if (!v) return null;
  const d = await deliverables.get(v.deliverable_id);
  const project = d && (await projects.get(d.project_id));
  if (!d || !project || v.version !== d.current_version) return null;
  // Internal review: managers, or the Department Lead on this project.
  if (!(await canLead(me, project))) return null;
  return { me, v, d, project };
}

/** Internal review: send back to the team with a note. */
export async function returnVersion(fd: FormData) {
  const ctx = await versionForManager(fd);
  if (!ctx || ctx.v.review_status !== "submitted") return;
  const { me, v, d, project } = ctx;
  const note = s(fd, "note", 2000);
  await versions.update(v.id, { review_status: "returned", review_note: note });
  await deliverables.update(d.id, { status: "in_progress", updated_at: new Date().toISOString() });
  await logEvent(project.id, me.name, `${d.title} v${v.version} returned to the team`);
  await internalNote(project.id, me, `↩️ ${d.title} v${v.version} needs more work.${note ? `\n${note}` : ""}`);
  refresh(project.id);
}

/** Internal review passed: show the watermarked preview to the client. */
export async function sendVersionToClient(fd: FormData) {
  const ctx = await versionForManager(fd);
  if (!ctx || ctx.v.review_status !== "submitted" || !ctx.v.preview_path) return;
  const { me, v, d, project } = ctx;
  const now = new Date().toISOString();
  await versions.update(v.id, { review_status: "sent", sent_at: now, review_note: s(fd, "note", 2000) });
  await deliverables.update(d.id, { status: "client_review", updated_at: now });
  if (!["released", "completed", "awaiting_balance"].includes(project.status)) {
    await projects.update(project.id, { status: "client_review", updated_at: now });
  }
  await logEvent(project.id, me.name, `${d.title} v${v.version} preview sent to the client`);
  await postUpdate(project, me, `👀 ${d.title}${v.version > 1 ? ` (version ${v.version})` : ""} is ready for your review.${s(fd, "note", 2000) ? `\n${s(fd, "note", 2000)}` : ""}\nTake a look: ${await siteUrl()}/portal/projects/${project.id}#deliverables`);
  refresh(project.id);
}

/* ───────────────────────── Client review ───────────────────────── */

async function versionForClient(fd: FormData) {
  const me = await requireUser(["client"]);
  const v = await versions.get(s(fd, "version_id", 60));
  if (!v) return null;
  const d = await deliverables.get(v.deliverable_id);
  const project = d && (await getProjectFor(me, d.project_id)); // own projects only
  if (!d || !project || v.version !== d.current_version || v.review_status !== "sent") return null;
  return { me, v, d, project };
}

export async function approveVersion(_prev: DeliveryState, fd: FormData): Promise<DeliveryState> {
  const ctx = await versionForClient(fd);
  if (!ctx) return { error: "This version can no longer be approved." };
  const { me, v, d, project } = ctx;
  const now = new Date().toISOString();
  const moved = await versions.updateWhere({ id: v.id, review_status: "sent" }, { review_status: "approved", responded_at: now });
  if (!moved) return { error: "Already answered." };
  await deliverables.update(d.id, { status: "approved", updated_at: now });
  await logEvent(project.id, me.name, `${d.title} v${v.version} approved by the client`);
  await postUpdate(project, me, `👍 I approve ${d.title}${v.version > 1 ? ` (version ${v.version})` : ""}.`);
  refresh(project.id);
  return { ok: "Approved — thank you! Your final files are released once any balance has been verified." };
}

export async function requestChanges(_prev: DeliveryState, fd: FormData): Promise<DeliveryState> {
  const ctx = await versionForClient(fd);
  if (!ctx) return { error: "This version can no longer be changed." };
  const { me, v, d, project } = ctx;
  const feedback = s(fd, "feedback", 4000);
  if (feedback.length < 5) return { error: "Please describe the changes you'd like." };
  const now = new Date().toISOString();
  const moved = await versions.updateWhere({ id: v.id, review_status: "sent" }, { review_status: "changes_requested", client_feedback: feedback, responded_at: now });
  if (!moved) return { error: "Already answered." };

  // Reference attachments uploaded with the feedback (already registered as client files).
  const ids = fd.getAll("attachment").map(String).slice(0, 20);
  const attached = ids.length ? (await files.findIn("id", ids)).filter((f) => f.project_id === project.id && f.uploaded_by_id === me.id) : [];
  for (const f of attached) await files.update(f.id, { version_id: v.id });

  await deliverables.update(d.id, { status: "changes_requested", updated_at: now });
  if (!["released", "completed", "awaiting_balance"].includes(project.status)) await projects.update(project.id, { status: "revision", updated_at: now });
  const { included, used } = await revisionAllowance(project.id);
  const over = included !== null && used > included;
  await logEvent(project.id, me.name, `Changes requested on ${d.title} v${v.version} (revision ${used}${included !== null ? ` of ${included} included` : ""})`);
  await postUpdate(
    project,
    me,
    `✏️ Changes requested on ${d.title}${v.version > 1 ? ` (version ${v.version})` : ""}:\n${feedback}${attached.length ? `\n📎 ${attached.map((f) => f.name).join(", ")}` : ""}`,
  );
  if (over) await internalNote(project.id, me, `⚠️ This is revision round ${used}; the accepted quotation includes ${included}. Consider quoting the extra work.`);
  refresh(project.id);
  return {
    ok: over
      ? `Thanks — the team has your feedback. Note: this is revision round ${used} and your quotation includes ${included}, so extra changes may be quoted separately.`
      : "Thanks — the team has your feedback and will send an updated version.",
  };
}

/* ───────────────────────── Release ───────────────────────── */

/**
 * The RELEASE button (brief §7 step 11). Enforced here on the server: only managers,
 * only an approved deliverable, and only once payment is verified — unless a Super
 * Administrator records an override reason. Every release is written to the audit log.
 */
export async function releaseDeliverable(_prev: DeliveryState, fd: FormData): Promise<DeliveryState> {
  const me = await requireManager();
  const d = await deliverables.get(s(fd, "deliverable_id", 60));
  if (!d) return { error: "Deliverable not found." };
  const project = await projects.get(d.project_id);
  if (!project) return { error: "Project not found." };
  const [v] = await versions.find({ deliverable_id: d.id, version: d.current_version });
  if (!v) return { error: "Upload a version first." };
  if (d.status === "released") return { error: "Already released." };

  const override = s(fd, "override", 500);
  const gate = await releaseGate(project);
  const problems = [
    ...(d.status !== "approved" ? [`the client hasn't approved v${v.version} in the portal`] : []),
    ...(!gate.ok ? [gate.reason.replace(/\.$/, "")] : []),
  ];
  if (problems.length) {
    if (me.role !== "super_admin") return { error: `Can't release yet: ${problems.join("; ")}.` };
    if (override.length < 10) return { error: `Can't release yet: ${problems.join("; ")}. To release anyway, a Super Administrator must give a reason.` };
  }

  const now = new Date().toISOString();
  const moved = await deliverables.updateWhere({ id: d.id, status: d.status }, { status: "released", released_at: now, released_by: me.name, release_note: override || null, updated_at: now });
  if (!moved) return { error: "Someone else just changed this deliverable. Refresh and try again." };
  await logEvent(project.id, me.name, `RELEASED ${d.title} v${v.version} — ${v.final_name}${override ? ` (override: ${override})` : ""}`);
  await postUpdate(project, me, `🎉 Your final files for ${d.title} are ready to download: ${await siteUrl()}/portal/projects/${project.id}#deliverables`);

  const all = await deliverables.find({ project_id: project.id });
  if (all.every((x) => x.id === d.id || x.status === "released") && project.status !== "completed") {
    await projects.update(project.id, { status: "completed", updated_at: now });
    await logEvent(project.id, "System", "All deliverables released — project completed");
  } else if (project.status === "awaiting_balance") {
    await projects.update(project.id, { status: "released", updated_at: now });
    await logEvent(project.id, "System", "Status: Awaiting Balance → Released (first final file released)");
  }
  refresh(project.id);
  return { ok: "Released. The client can now download the final file." };
}

/* ───────────────────────── Tasks ───────────────────────── */

const PRIORITIES: TaskPriority[] = ["low", "normal", "high", "urgent"];
const STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];

export async function createTask(_prev: DeliveryState, fd: FormData): Promise<DeliveryState> {
  const me = await requireStaff();
  const project = await projects.get(s(fd, "project_id", 60));
  if (!project || !(await canLead(me, project))) return { error: "Not allowed." };
  const title = s(fd, "title", 200);
  if (title.length < 2) return { error: "What's the task?" };
  const assignee = s(fd, "assignee_id", 60) ? await users.get(s(fd, "assignee_id", 60)) : null;
  if (assignee && !isStaff(assignee)) return { error: "Tasks can only be assigned to team members." };
  const priority = PRIORITIES.find((p) => p === s(fd, "priority")) ?? "normal";
  const due = s(fd, "due_date", 10);
  const deliverableId = s(fd, "deliverable_id", 60) || null;
  const now = new Date().toISOString();
  await tasks.insert({
    id: randomUUID(),
    project_id: project.id,
    deliverable_id: deliverableId,
    title,
    description: s(fd, "description", 2000),
    assignee_id: assignee?.id ?? null,
    priority,
    status: "todo",
    due_date: DATE_RE.test(due) ? due : null,
    created_by: me.name,
    created_at: now,
    updated_at: now,
    completed_at: null,
  });
  // Assigning someone gives them access to the project.
  if (assignee && !(await members.find({ project_id: project.id, user_id: assignee.id })).length)
    await members.insert({ id: randomUUID(), project_id: project.id, user_id: assignee.id });
  await logEvent(project.id, me.name, `Task created: ${title}${assignee ? ` → ${assignee.name}` : ""}`);
  if (assignee) await internalNote(project.id, me, `📌 New task for ${assignee.name}: ${title}${DATE_RE.test(due) ? ` (due ${due})` : ""}`);
  refresh(project.id);
  return { ok: "Task added.", at: Date.now() };
}

export async function setTaskStatus(fd: FormData) {
  const me = await requireUser();
  if (!isStaff(me)) return;
  const t = await tasks.get(s(fd, "task_id", 60));
  const status = STATUSES.find((x) => x === s(fd, "status"));
  if (!t || !status || t.status === status) return;
  // Assignees move their own tasks; managers and the project's lead move any.
  if (t.assignee_id !== me.id) {
    const project = await projects.get(t.project_id);
    if (!project || !(await canLead(me, project))) return;
  }
  const now = new Date().toISOString();
  await tasks.update(t.id, { status, updated_at: now, completed_at: status === "done" ? now : null });
  await logEvent(t.project_id, me.name, `Task “${t.title}”: ${status.replace("_", " ")}`);
  refresh(t.project_id);
}

export async function deleteTask(fd: FormData) {
  const me = await requireStaff();
  const t = await tasks.get(s(fd, "task_id", 60));
  if (!t) return;
  const project = await projects.get(t.project_id);
  if (!project || !(await canLead(me, project))) return;
  await tasks.remove({ id: t.id });
  await logEvent(t.project_id, me.name, `Task deleted: ${t.title}`);
  refresh(t.project_id);
}
