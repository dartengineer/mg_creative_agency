import "server-only";
import { randomUUID } from "crypto";
import { table } from "./db/table";
import { newReference } from "./db";
import { isManager, type SafeUser } from "./users";

export const PROJECT_STATUSES = [
  "awaiting_deposit",
  "scheduled",
  "in_progress",
  "internal_review",
  "client_review",
  "revision",
  "awaiting_balance",
  "released",
  "completed",
  "on_hold",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  awaiting_deposit: "Awaiting Deposit",
  scheduled: "Scheduled",
  in_progress: "In Progress",
  internal_review: "Internal Review",
  client_review: "Client Review",
  revision: "Revision",
  awaiting_balance: "Awaiting Balance",
  released: "Released",
  completed: "Completed",
  on_hold: "On Hold",
};

/** Clients never see internal stages. */
export function clientStatusLabel(s: ProjectStatus) {
  return s === "internal_review" ? "In Progress" : PROJECT_STATUS_LABELS[s];
}

/** Which tab a project appears under in the client portal. */
export function clientGroup(p: Project): "active" | "feedback" | "completed" | "archived" {
  if (p.archived || p.status === "on_hold") return "archived";
  if (p.status === "completed" || p.status === "released") return "completed";
  if (p.status === "client_review") return "feedback";
  return "active";
}

export type Project = {
  id: string;
  reference: string;
  title: string;
  client_id: string;
  lead_id: string | null;
  services: string[];
  description: string;
  status: ProjectStatus;
  start_date: string | null;
  due_date: string | null;
  archived: boolean;
  created_at: string;
  updated_at: string;
};

export type ProjectMember = { id: string; project_id: string; user_id: string };

export type Milestone = {
  id: string;
  project_id: string;
  title: string;
  due_date: string | null;
  done: boolean;
  position: number;
  created_at: string;
};

export type Message = {
  id: string;
  project_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  body: string;
  /** Internal team discussion — never visible to the client. */
  internal: boolean;
  created_at: string;
};

export type MessageRead = { id: string; user_id: string; project_id: string; last_read_at: string };

export type ProjectEvent = { id: string; project_id: string; actor_name: string; detail: string; created_at: string };

export const projects = table<Project>("projects");
export const members = table<ProjectMember>("project_members");
export const milestones = table<Milestone>("milestones");
export const messages = table<Message>("messages");
export const reads = table<MessageRead>("message_reads");
export const events = table<ProjectEvent>("project_events");

export async function logEvent(projectId: string, actor: string, detail: string) {
  await events.insert({ id: randomUUID(), project_id: projectId, actor_name: actor, detail, created_at: new Date().toISOString() });
}

export async function createProject(
  input: Pick<Project, "title" | "client_id" | "lead_id" | "services" | "description" | "status" | "start_date" | "due_date">,
  actor: string,
) {
  const now = new Date().toISOString();
  const project: Project = { ...input, id: randomUUID(), reference: newReference("MGJ"), archived: false, created_at: now, updated_at: now };
  await projects.insert(project);
  await logEvent(project.id, actor, "Project created");
  return project;
}

/** Projects the user may see: managers see all, staff see assigned, clients see their own. */
export async function projectsFor(user: SafeUser) {
  if (isManager(user)) return projects.find({}, { order: "updated_at", desc: true });
  if (user.role === "client") return projects.find({ client_id: user.id }, { order: "updated_at", desc: true });
  const mine = await members.find({ user_id: user.id });
  return projects.findIn("id", mine.map((m) => m.project_id), { order: "updated_at", desc: true });
}

export async function canAccessProject(user: SafeUser, project: Project) {
  if (isManager(user)) return true;
  if (user.role === "client") return project.client_id === user.id;
  const [m] = await members.find({ project_id: project.id, user_id: user.id });
  return Boolean(m);
}

/** Loads a project and checks access; returns null if missing or not allowed. */
export async function getProjectFor(user: SafeUser, id: string) {
  const project = await projects.get(id);
  if (!project || !(await canAccessProject(user, project))) return null;
  return project;
}

export async function visibleMessages(user: SafeUser, projectId: string) {
  const all = await messages.find({ project_id: projectId }, { order: "created_at" });
  return user.role === "client" ? all.filter((m) => !m.internal) : all;
}

export async function markRead(userId: string, projectId: string) {
  const now = new Date().toISOString();
  const [r] = await reads.find({ user_id: userId, project_id: projectId });
  if (r) await reads.update(r.id, { last_read_at: now });
  else await reads.insert({ id: randomUUID(), user_id: userId, project_id: projectId, last_read_at: now });
}

/** Unread message counts per project for this user. */
export async function unreadCounts(user: SafeUser, projectIds: string[]) {
  const counts: Record<string, number> = {};
  if (!projectIds.length) return counts;
  const [msgs, myReads] = await Promise.all([messages.findIn("project_id", projectIds), reads.find({ user_id: user.id })]);
  const last = new Map(myReads.map((r) => [r.project_id, r.last_read_at]));
  for (const m of msgs) {
    if (m.sender_id === user.id) continue;
    if (user.role === "client" && m.internal) continue;
    const seen = last.get(m.project_id);
    if (!seen || m.created_at > seen) counts[m.project_id] = (counts[m.project_id] ?? 0) + 1;
  }
  return counts;
}

export function progressOf(ms: Milestone[]) {
  if (!ms.length) return 0;
  return Math.round((ms.filter((m) => m.done).length / ms.length) * 100);
}
