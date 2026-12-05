"use server";
import { randomUUID } from "crypto";
import { revalidatePath, updateTag } from "next/cache";
import { requireManager, requireStaff, requireSuperAdmin } from "./auth";
import { DEPARTMENT_IDS } from "./internship";
import { MAX_KOBO, parseNaira } from "./money";
import { announcements, expenses, EXPENSE_CATEGORIES, EXPENSE_METHODS, type ExpenseCategory, type ExpenseMethod } from "./ops";
import { projects } from "./projects";
import { SETTINGS_ID, SETTINGS_TAG, settingsTable, type AgencySettings } from "./settings";
import { isLead, isManager } from "./users";

export type OpsState = { error?: string; ok?: string; at?: number } | null;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const s = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const int = (v: string, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

/* ───────────────────────── Settings (Super Administrator) ───────────────────────── */

export async function saveSettings(_prev: OpsState, fd: FormData): Promise<OpsState> {
  const me = await requireSuperAdmin();
  const email = s(fd, "email", 160).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid contact email." };
  const phone = s(fd, "phone", 40);
  if (phone.replace(/\D/g, "").length < 7) return { error: "Enter a valid phone number." };
  // wa.me links need the number in international format, digits only.
  const whatsapp = s(fd, "whatsapp", 30).replace(/\D/g, "") || phone.replace(/\D/g, "").replace(/^0/, "234");
  if (whatsapp.length < 10 || whatsapp.length > 15) return { error: "WhatsApp number should be in international format, e.g. 2348012345678." };

  const socials: { label: string; href: string }[] = [];
  for (const label of ["Instagram", "LinkedIn", "Behance", "X", "TikTok", "YouTube"]) {
    const href = s(fd, `social_${label.toLowerCase()}`, 300);
    if (!href) continue;
    if (!/^https:\/\/[^\s]+$/.test(href)) return { error: `${label} link must start with https://` };
    socials.push({ label, href });
  }

  const deposit = int(s(fd, "deposit_percent", 6), 0, 100);
  const vat = int(s(fd, "vat_percent", 6), 0, 50);
  const validDays = int(s(fd, "quote_valid_days", 6), 1, 365);
  if (deposit === null) return { error: "Deposit % must be between 0 and 100." };
  if (vat === null) return { error: "VAT % must be between 0 and 50." };
  if (validDays === null) return { error: "Quotes must be valid for 1–365 days." };
  const accountNumber = s(fd, "account_number", 20).replace(/\s/g, "");
  if (accountNumber && !/^\d{10}$/.test(accountNumber)) return { error: "Nigerian account numbers (NUBAN) are 10 digits." };
  const bankName = s(fd, "bank_name", 80);
  if (accountNumber && !bankName) return { error: "Add the bank name for the account number." };

  const data: AgencySettings = {
    agency: { email, phone, whatsapp, location: s(fd, "location", 160), hours: s(fd, "hours", 120), socials },
    billing: {
      legalName: s(fd, "legal_name", 160) || "MG Creative Agency",
      address: s(fd, "address", 300),
      rcNumber: s(fd, "rc_number", 30),
      depositPercent: deposit,
      vatPercent: vat,
      quoteValidDays: validDays,
      bank: { bankName, accountName: s(fd, "account_name", 160), accountNumber },
      defaultTerms: s(fd, "default_terms", 4000),
    },
  };
  const row = { id: SETTINGS_ID, data, updated_at: new Date().toISOString(), updated_by: me.name };
  if (await settingsTable.get(SETTINGS_ID)) await settingsTable.update(SETTINGS_ID, row);
  else await settingsTable.insert(row);

  updateTag(SETTINGS_TAG);
  revalidatePath("/", "layout"); // footer, contact page, documents
  return { ok: "Settings saved. The website, portal and documents now use them.", at: Date.now() };
}

/* ───────────────────────── Announcements ───────────────────────── */

export async function postAnnouncement(_prev: OpsState, fd: FormData): Promise<OpsState> {
  const me = await requireStaff();
  if (!isManager(me) && !isLead(me)) return { error: "Only managers and department leads can post announcements." };
  const title = s(fd, "title", 160);
  const body = s(fd, "body", 4000);
  if (title.length < 3) return { error: "Add a short title." };
  let department: string | null = s(fd, "department", 40) || null;
  if (department && !(DEPARTMENT_IDS as readonly string[]).includes(department)) return { error: "Unknown department." };
  // Leads post to their own department only.
  if (isLead(me) && !isManager(me)) {
    if (!me.department) return { error: "Ask a Super Administrator to set your department first." };
    department = me.department;
  }
  await announcements.insert({
    id: randomUUID(),
    title,
    body,
    department,
    pinned: isManager(me) && fd.get("pinned") === "on",
    author: me.name,
    author_id: me.id,
    created_at: new Date().toISOString(),
  });
  revalidatePath("/admin");
  return { ok: "Posted.", at: Date.now() };
}

export async function deleteAnnouncement(fd: FormData) {
  const me = await requireStaff();
  const a = await announcements.get(s(fd, "id", 60));
  if (!a || (!isManager(me) && a.author_id !== me.id)) return;
  await announcements.remove({ id: a.id });
  revalidatePath("/admin");
}

/* ───────────────────────── Expenses (managers) ───────────────────────── */

export async function addExpense(_prev: OpsState, fd: FormData): Promise<OpsState> {
  const me = await requireManager();
  const amount = parseNaira(s(fd, "amount", 20));
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_KOBO) return { error: "Enter the amount spent, e.g. 25000." };
  const spentOn = s(fd, "spent_on", 10);
  if (!DATE_RE.test(spentOn)) return { error: "Choose the date." };
  const description = s(fd, "description", 300);
  if (description.length < 2) return { error: "Describe what it was for." };
  const category = (Object.keys(EXPENSE_CATEGORIES) as ExpenseCategory[]).find((c) => c === s(fd, "category")) ?? "other";
  const method = (Object.keys(EXPENSE_METHODS) as ExpenseMethod[]).find((m) => m === s(fd, "method")) ?? "bank_transfer";
  const projectId = s(fd, "project_id", 60) || null;
  if (projectId && !(await projects.get(projectId))) return { error: "Project not found." };
  await expenses.insert({
    id: randomUUID(),
    spent_on: spentOn,
    category,
    description,
    vendor: s(fd, "vendor", 160),
    amount,
    method,
    project_id: projectId,
    reference: s(fd, "reference", 120),
    recorded_by: me.name,
    recorded_by_id: me.id,
    created_at: new Date().toISOString(),
  });
  revalidatePath("/admin/finance");
  revalidatePath("/admin/reports");
  return { ok: "Expense recorded.", at: Date.now() };
}

export async function deleteExpense(fd: FormData) {
  await requireManager();
  const e = await expenses.get(s(fd, "id", 60));
  if (!e) return;
  await expenses.remove({ id: e.id });
  revalidatePath("/admin/finance");
  revalidatePath("/admin/reports");
}
