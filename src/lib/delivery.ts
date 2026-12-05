import "server-only";
import { table } from "./db/table";
import { billingForProject } from "./billing";
import { canAccessProject, projects, type Project } from "./projects";
import { isLead, isManager, isStaff, type SafeUser } from "./users";
import {
  type DeliverableStatus,
  type FileKind,
  type PreviewType,
  type ReviewStatus,
  type TaskPriority,
  type TaskStatus,
} from "./delivery-labels";

export * from "./delivery-labels";

export type Deliverable = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: DeliverableStatus;
  current_version: number;
  created_by: string;
  created_at: string;
  updated_at: string;
  released_at: string | null;
  released_by: string | null;
  release_note: string | null;
};

export type DeliverableVersion = {
  id: string;
  deliverable_id: string;
  project_id: string;
  version: number;
  note: string;
  uploaded_by: string;
  uploaded_by_id: string;
  created_at: string;
  /** The clean original — private; clients only get it after release. */
  final_path: string;
  final_name: string;
  final_mime: string;
  final_size: number;
  /** Watermarked preview — what the client reviews. */
  preview_path: string | null;
  preview_mime: string | null;
  preview_type: PreviewType;
  /** "auto" = burned in by our server; "agency" = uploaded already watermarked. */
  watermark: "auto" | "agency" | "none";
  review_status: ReviewStatus;
  review_note: string;
  sent_at: string | null;
  client_feedback: string;
  responded_at: string | null;
};

export type ProjectFile = {
  id: string;
  project_id: string;
  kind: FileKind;
  name: string;
  mime: string;
  size: number;
  path: string;
  note: string;
  version_id: string | null;
  uploaded_by: string;
  uploaded_by_id: string;
  uploader_role: string;
  created_at: string;
};

export type Task = {
  id: string;
  project_id: string;
  deliverable_id: string | null;
  title: string;
  description: string;
  assignee_id: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

export const deliverables = table<Deliverable>("deliverables");
export const versions = table<DeliverableVersion>("deliverable_versions");
export const files = table<ProjectFile>("project_files");
export const tasks = table<Task>("tasks");

/* ───────────────────────── Access rules ───────────────────────── */

/** Clients see a version only once it has been sent to them. */
export const clientCanSeeVersion = (v: DeliverableVersion) => ["sent", "approved", "changes_requested"].includes(v.review_status);

export function canSeeFile(user: SafeUser, f: ProjectFile) {
  return user.role === "client" ? f.kind !== "internal" : true; // project access is checked separately
}

/**
 * Which part of a version this user may load: the clean final only after release
 * (or for the team), the preview once sent to the client.
 */
export function versionAccess(user: SafeUser, d: Deliverable, v: DeliverableVersion) {
  if (isStaff(user)) return { preview: true, final: true };
  return { preview: clientCanSeeVersion(v), final: d.status === "released" && v.version === d.current_version };
}

export async function loadVersionFor(user: SafeUser, versionId: string) {
  const v = await versions.get(versionId);
  if (!v) return null;
  const [d, project] = await Promise.all([deliverables.get(v.deliverable_id), projects.get(v.project_id)]);
  if (!d || !project || !(await canAccessProject(user, project))) return null;
  return { v, d, project, access: versionAccess(user, d, v) };
}

/* ───────────────────────── Release gate ───────────────────────── */

/**
 * Final files may be released only when the money is in: every invoice paid and
 * nothing left uninvoiced on the accepted quotation (brief §7 steps 8–11).
 */
export async function releaseGate(project: Pick<Project, "id">): Promise<{ ok: boolean; reason: string }> {
  const { accepted, invoices, summary } = await billingForProject(project.id, false);
  const live = invoices.filter((i) => i.status !== "void");
  if (!accepted && live.length === 0) return { ok: false, reason: "No quotation or invoice on record for this project." };
  if (summary.claims > 0) return { ok: false, reason: "A payment notice is waiting to be confirmed on the invoice page." };
  if (summary.outstanding > 0) return { ok: false, reason: "There's an unpaid balance — final files unlock once it's verified." };
  if (summary.uninvoiced > 0) return { ok: false, reason: "Part of the accepted quotation hasn't been invoiced yet — issue the balance invoice first." };
  return { ok: true, reason: "" };
}

/** Revision rounds included in the accepted quotation, and how many the client has used. */
export async function revisionAllowance(projectId: string) {
  const [{ accepted }, all] = await Promise.all([billingForProject(projectId, false), versions.find({ project_id: projectId })]);
  return { included: accepted?.revisions ?? null, used: all.filter((v) => v.review_status === "changes_requested").length };
}

export const isManagerOrMember = async (user: SafeUser, project: Project) => isManager(user) || (isStaff(user) && (await canAccessProject(user, project)));

/** Managers, or a Department Lead on the project: may assign tasks, add deliverables and do internal review. */
export const canLead = async (user: SafeUser, project: Project) => isManager(user) || (isLead(user) && (await canAccessProject(user, project)));
