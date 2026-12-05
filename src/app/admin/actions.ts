"use server";

import { revalidatePath } from "next/cache";
import { requireManager } from "@/lib/auth";
import { db, leadsDb } from "@/lib/db";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/leads";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/internship";
import { TZ_OFFSET } from "@/lib/format";

export async function updateStatus(formData: FormData) {
  await requireManager();
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as ApplicationStatus;
  if (!APPLICATION_STATUSES.includes(status)) throw new Error("Invalid status");
  await db.update(id, { status });
  // TODO: optionally email the applicant about the status change (brief §13).
  revalidatePath(`/admin/applications/${id}`);
  revalidatePath("/admin", "layout");
}

export async function saveInterview(formData: FormData) {
  await requireManager();
  const id = String(formData.get("id"));
  const local = String(formData.get("interview_at") ?? "");
  const interview_at = local ? new Date(`${local}:00${TZ_OFFSET}`).toISOString() : null;
  const app = await db.get(id);
  if (!app) throw new Error("Application not found");
  // Scheduling an interview moves early-stage applications forward automatically.
  const advance = interview_at && ["new", "under_review", "shortlisted"].includes(app.status);
  await db.update(id, { interview_at, ...(advance ? { status: "interview_scheduled" as const } : {}) });
  revalidatePath(`/admin/applications/${id}`);
}

export async function addNote(formData: FormData) {
  const user = await requireManager();
  const id = String(formData.get("id"));
  const body = String(formData.get("body") ?? "").trim().slice(0, 4000);
  if (!body) return;
  await db.addNote(id, body, user.name);
  revalidatePath(`/admin/applications/${id}`);
}

/* ───────────────────────── Leads ───────────────────────── */

export async function updateLeadStatus(formData: FormData) {
  await requireManager();
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as LeadStatus;
  if (!LEAD_STATUSES.includes(status)) throw new Error("Invalid status");
  await leadsDb.update(id, { status });
  revalidatePath("/admin", "layout");
}

export async function addLeadNote(formData: FormData) {
  const user = await requireManager();
  const id = String(formData.get("id"));
  const body = String(formData.get("body") ?? "").trim().slice(0, 4000);
  if (!body) return;
  await leadsDb.addNote(id, body, user.name);
  revalidatePath(`/admin/leads/${id}`);
}
