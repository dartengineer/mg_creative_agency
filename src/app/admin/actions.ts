"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkPassword, createSession, destroySession, loginThrottled, requireAdmin } from "@/lib/auth";
import { db, leadsDb } from "@/lib/db";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/leads";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/internship";
import { TZ_OFFSET } from "@/lib/format";
import { configProblems } from "@/lib/env";

export async function login(_prev: { error: string } | null, formData: FormData) {
  if (configProblems().length) return { error: "Admin isn't configured yet — see the setup message above." };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (loginThrottled(ip)) return { error: "Too many attempts. Please wait 15 minutes and try again." };
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) return { error: "Incorrect password." };
  await createSession();
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

export async function updateStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as ApplicationStatus;
  if (!APPLICATION_STATUSES.includes(status)) throw new Error("Invalid status");
  await db.update(id, { status });
  // TODO: optionally email the applicant about the status change (brief §13).
  revalidatePath(`/admin/applications/${id}`);
  revalidatePath("/admin", "layout");
}

export async function saveInterview(formData: FormData) {
  await requireAdmin();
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
  await requireAdmin();
  const id = String(formData.get("id"));
  const body = String(formData.get("body") ?? "").trim().slice(0, 4000);
  const author = String(formData.get("author") ?? "").trim().slice(0, 60) || "Admin";
  if (!body) return;
  await db.addNote(id, body, author);
  revalidatePath(`/admin/applications/${id}`);
}

/* ───────────────────────── Leads ───────────────────────── */

export async function updateLeadStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as LeadStatus;
  if (!LEAD_STATUSES.includes(status)) throw new Error("Invalid status");
  await leadsDb.update(id, { status });
  revalidatePath("/admin", "layout");
}

export async function addLeadNote(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const body = String(formData.get("body") ?? "").trim().slice(0, 4000);
  const author = String(formData.get("author") ?? "").trim().slice(0, 60) || "Admin";
  if (!body) return;
  await leadsDb.addNote(id, body, author);
  revalidatePath(`/admin/leads/${id}`);
}
