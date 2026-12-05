"use server";

import { randomUUID } from "crypto";
import { siteUrl } from "./site-url";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser, requireManager, requireSuperAdmin, requireUser, startSession } from "./auth";
import { leadsDb } from "./db";
import { hashPassword, passwordProblem, verifyPassword } from "./password";
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  createProject,
  getProjectFor,
  logEvent,
  markRead,
  members,
  messages,
  milestones,
  projects,
  type ProjectStatus,
} from "./projects";
import { SERVICE_IDS } from "./site";
import { DEPARTMENT_IDS } from "./internship";
import { STAFF_ROLES, createInvitedUser, findUserByEmail, isManager, isStaff, issueAccessLink, users, type StaffRole } from "./users";

export type ActionState = { error?: string; ok?: string; link?: string; id?: string } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const s = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const dateOrNull = (v: string) => (DATE_RE.test(v) ? v : null);

async function linkFor(token: string) {
  return `${await siteUrl()}/invite/${token}`;
}

/* ───────────────────────── Accounts: clients & team ───────────────────────── */

export async function createClientAccount(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireManager();
  const name = s(fd, "name", 120);
  const email = s(fd, "email", 160).toLowerCase();
  if (name.length < 2) return { error: "Please enter the client's name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email." };
  if (await findUserByEmail(email)) return { error: "An account with this email already exists." };
  const { user, token } = await createInvitedUser({ name, email, role: "client", phone: s(fd, "phone", 30), company: s(fd, "company", 120) });

  const leadId = s(fd, "lead_id", 60);
  if (leadId) {
    const actor = (await getCurrentUser())?.name ?? "Admin";
    await leadsDb.addNote(leadId, `Client account created for ${email}.`, actor);
  }
  revalidatePath("/admin/clients");
  return { ok: `Account created for ${name}.`, link: await linkFor(token), id: user.id };
}

export async function inviteStaff(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireSuperAdmin();
  const name = s(fd, "name", 120);
  const email = s(fd, "email", 160).toLowerCase();
  const role = s(fd, "role") as StaffRole;
  if (name.length < 2) return { error: "Please enter a name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email." };
  if (!STAFF_ROLES.includes(role)) return { error: "Please choose a role." };
  if (await findUserByEmail(email)) return { error: "An account with this email already exists." };
  const dept = s(fd, "department", 40);
  const department = (DEPARTMENT_IDS as readonly string[]).includes(dept) ? dept : null;
  if (role === "lead" && !department) return { error: "Choose the department this lead manages." };
  const { user, token } = await createInvitedUser({ name, email, role, phone: s(fd, "phone", 30), department });
  revalidatePath("/admin/team");
  return { ok: `Invite created for ${name}.`, link: await linkFor(token), id: user.id };
}

/** New invite / password-reset link. Managers can do this for clients; only super admins for staff. */
export async function issueLink(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireManager();
  const target = await users.get(s(fd, "user_id", 60));
  if (!target) return { error: "Account not found." };
  if (isStaff(target) && me.role !== "super_admin") return { error: "Only a Super Administrator can reset team accounts." };
  if (target.status === "disabled") return { error: "Enable the account first." };
  return { ok: "New link created. It works once and expires in 7 days.", link: await linkFor(await issueAccessLink(target.id)) };
}

export async function setUserStatus(fd: FormData) {
  const me = await requireManager();
  const target = await users.get(s(fd, "user_id", 60));
  if (!target || target.id === me.id) return;
  if (isStaff(target) && me.role !== "super_admin") return;
  const disable = s(fd, "action") === "disable";
  await users.update(target.id, {
    status: disable ? "disabled" : target.password_hash ? "active" : "invited",
    session_version: target.session_version + 1, // sign out everywhere
  });
  revalidatePath("/admin", "layout");
}

export async function changeRole(fd: FormData) {
  const me = await requireSuperAdmin();
  const target = await users.get(s(fd, "user_id", 60));
  const role = s(fd, "role") as StaffRole;
  if (!target || !isStaff(target) || !STAFF_ROLES.includes(role)) return;
  const dept = s(fd, "department", 40);
  const department = (DEPARTMENT_IDS as readonly string[]).includes(dept) ? dept : null;
  // You can set your own department, but not change your own role.
  if (target.id === me.id) {
    if ((target.department ?? null) !== department) await users.update(target.id, { department });
  } else {
    await users.update(target.id, { role, department, ...(role !== target.role ? { session_version: target.session_version + 1 } : {}) });
  }
  revalidatePath("/admin/team");
}

export async function updateClient(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireManager();
  const target = await users.get(s(fd, "user_id", 60));
  if (!target || target.role !== "client") return { error: "Client not found." };
  const name = s(fd, "name", 120);
  if (name.length < 2) return { error: "Name is required." };
  await users.update(target.id, { name, phone: s(fd, "phone", 30), company: s(fd, "company", 120) });
  revalidatePath(`/admin/clients/${target.id}`);
  return { ok: "Saved." };
}

/* ───────────────────────── My account ───────────────────────── */

export async function updateMyProfile(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const name = s(fd, "name", 120);
  if (name.length < 2) return { error: "Please enter your name." };
  await users.update(me.id, {
    name,
    phone: s(fd, "phone", 30),
    ...(me.role === "client" ? { company: s(fd, "company", 120) } : {}),
  });
  revalidatePath("/", "layout");
  return { ok: "Profile saved." };
}

export async function changeMyPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const full = await users.get(me.id);
  if (!full || !(await verifyPassword(String(fd.get("current") ?? ""), full.password_hash)))
    return { error: "Your current password is incorrect." };
  const next = String(fd.get("password") ?? "");
  if (next !== String(fd.get("confirm") ?? "")) return { error: "The new passwords don't match." };
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  const session_version = full.session_version + 1; // signs out other devices
  await users.update(me.id, { password_hash: await hashPassword(next), session_version });
  await startSession({ id: me.id, session_version });
  return { ok: "Password changed. Other devices have been signed out." };
}

/* ───────────────────────── Projects ───────────────────────── */

const STANDARD_MILESTONES = ["Brief & scope confirmed", "Deposit received", "First concepts", "Feedback & revisions", "Final delivery"];

export async function createProjectAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireManager();
  const client = await users.get(s(fd, "client_id", 60));
  if (!client || client.role !== "client") return { error: "Please choose a client." };
  const title = s(fd, "title", 160);
  if (title.length < 3) return { error: "Please enter a project title." };
  const services = fd.getAll("services").map(String).filter((x) => (SERVICE_IDS as readonly string[]).includes(x));
  const status = s(fd, "status") as ProjectStatus;
  const leadId = s(fd, "lead_id", 60) || null;

  const project = await createProject(
    {
      title,
      client_id: client.id,
      lead_id: leadId,
      services,
      description: s(fd, "description", 5000),
      status: PROJECT_STATUSES.includes(status) ? status : "awaiting_deposit",
      start_date: dateOrNull(s(fd, "start_date", 10)),
      due_date: dateOrNull(s(fd, "due_date", 10)),
    },
    me.name,
  );

  const teamIds = fd.getAll("members").map(String);
  const staff = await users.findIn("id", teamIds);
  for (const u of staff.filter(isStaff)) await members.insert({ id: randomUUID(), project_id: project.id, user_id: u.id });

  if (fd.get("standard_milestones")) {
    const now = new Date().toISOString();
    for (const [i, t] of STANDARD_MILESTONES.entries())
      await milestones.insert({ id: randomUUID(), project_id: project.id, title: t, due_date: null, done: false, position: i, created_at: now });
  }

  if (leadId) {
    await leadsDb.update(leadId, { status: "won" });
    await leadsDb.addNote(leadId, `Converted to project ${project.reference}.`, me.name);
  }
  redirect(`/admin/projects/${project.id}`);
}

async function projectForAction(fd: FormData, managerOnly = false) {
  const me = await requireUser();
  if (!isStaff(me) || (managerOnly && !isManager(me))) throw new Error("Not allowed");
  const project = await getProjectFor(me, s(fd, "project_id", 60));
  if (!project) throw new Error("Project not found");
  return { me, project };
}

function touch(id: string) {
  return projects.update(id, { updated_at: new Date().toISOString() });
}

export async function setProjectStatus(fd: FormData) {
  const { me, project } = await projectForAction(fd);
  const status = s(fd, "status") as ProjectStatus;
  if (!PROJECT_STATUSES.includes(status) || status === project.status) return;
  await projects.update(project.id, { status, updated_at: new Date().toISOString() });
  await logEvent(project.id, me.name, `Status: ${PROJECT_STATUS_LABELS[project.status]} → ${PROJECT_STATUS_LABELS[status]}`);
  revalidatePath(`/admin/projects/${project.id}`);
}

export async function updateProjectDetails(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { me, project } = await projectForAction(fd, true);
  const title = s(fd, "title", 160);
  if (title.length < 3) return { error: "Title is too short." };
  await projects.update(project.id, {
    title,
    description: s(fd, "description", 5000),
    services: fd.getAll("services").map(String).filter((x) => (SERVICE_IDS as readonly string[]).includes(x)),
    start_date: dateOrNull(s(fd, "start_date", 10)),
    due_date: dateOrNull(s(fd, "due_date", 10)),
    updated_at: new Date().toISOString(),
  });
  await logEvent(project.id, me.name, "Project details updated");
  revalidatePath(`/admin/projects/${project.id}`);
  return { ok: "Saved." };
}

export async function toggleArchive(fd: FormData) {
  const { me, project } = await projectForAction(fd, true);
  await projects.update(project.id, { archived: !project.archived });
  await logEvent(project.id, me.name, project.archived ? "Project restored" : "Project archived");
  revalidatePath(`/admin/projects/${project.id}`);
}

export async function addMember(fd: FormData) {
  const { me, project } = await projectForAction(fd, true);
  const u = await users.get(s(fd, "user_id", 60));
  if (!u || !isStaff(u)) return;
  if ((await members.find({ project_id: project.id, user_id: u.id })).length) return;
  await members.insert({ id: randomUUID(), project_id: project.id, user_id: u.id });
  await logEvent(project.id, me.name, `${u.name} added to the team`);
  revalidatePath(`/admin/projects/${project.id}`);
}

export async function removeMember(fd: FormData) {
  const { me, project } = await projectForAction(fd, true);
  const u = await users.get(s(fd, "user_id", 60));
  await members.remove({ project_id: project.id, user_id: s(fd, "user_id", 60) });
  await logEvent(project.id, me.name, `${u?.name ?? "A member"} removed from the team`);
  revalidatePath(`/admin/projects/${project.id}`);
}

/* ───────────────────────── Milestones ───────────────────────── */

export async function addMilestone(fd: FormData) {
  const { me, project } = await projectForAction(fd);
  const title = s(fd, "title", 160);
  if (!title) return;
  const existing = await milestones.find({ project_id: project.id });
  await milestones.insert({
    id: randomUUID(),
    project_id: project.id,
    title,
    due_date: dateOrNull(s(fd, "due_date", 10)),
    done: false,
    position: existing.length ? Math.max(...existing.map((m) => m.position)) + 1 : 0,
    created_at: new Date().toISOString(),
  });
  await logEvent(project.id, me.name, `Milestone added: ${title}`);
  await touch(project.id);
  revalidatePath(`/admin/projects/${project.id}`);
}

export async function toggleMilestone(fd: FormData) {
  const { me, project } = await projectForAction(fd);
  const m = await milestones.get(s(fd, "milestone_id", 60));
  if (!m || m.project_id !== project.id) return;
  await milestones.update(m.id, { done: !m.done });
  await logEvent(project.id, me.name, `${m.done ? "Reopened" : "Completed"} milestone: ${m.title}`);
  await touch(project.id);
  revalidatePath(`/admin/projects/${project.id}`);
}

export async function deleteMilestone(fd: FormData) {
  const { me, project } = await projectForAction(fd, true);
  const m = await milestones.get(s(fd, "milestone_id", 60));
  if (!m || m.project_id !== project.id) return;
  await milestones.remove({ id: m.id });
  await logEvent(project.id, me.name, `Milestone removed: ${m.title}`);
  revalidatePath(`/admin/projects/${project.id}`);
}

/* ───────────────────────── Messages ───────────────────────── */

export async function sendMessage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const project = await getProjectFor(me, s(fd, "project_id", 60));
  if (!project) return { error: "Project not found." };
  const body = String(fd.get("body") ?? "").trim().slice(0, 4000);
  if (!body) return { error: "Write a message first." };
  // Only staff can post internal notes; clients' messages are always client-visible.
  const internal = isStaff(me) && fd.get("internal") === "1";
  await messages.insert({
    id: randomUUID(),
    project_id: project.id,
    sender_id: me.id,
    sender_name: me.name,
    sender_role: me.role,
    body,
    internal,
    created_at: new Date().toISOString(),
  });
  await markRead(me.id, project.id);
  await touch(project.id);
  // TODO: email notification to the other side (brief §13).
  revalidatePath(isStaff(me) ? `/admin/projects/${project.id}` : `/portal/projects/${project.id}`);
  return { ok: "sent", id: randomUUID() };
}
