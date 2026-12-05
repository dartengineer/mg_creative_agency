import "server-only";
import { table } from "./db/table";
import type { ExpenseCategory, ExpenseMethod } from "./ops-labels";
import { isManager, type SafeUser } from "./users";

export * from "./ops-labels";

/** Internal announcement — to everyone, or to one department (brief §12). */
export type Announcement = {
  id: string;
  title: string;
  body: string;
  /** null = whole team */
  department: string | null;
  pinned: boolean;
  author: string;
  author_id: string;
  created_at: string;
};

/** Money going out (brief §9 Finance: "expenses and revenue records"). Amount in kobo. */
export type Expense = {
  id: string;
  spent_on: string;
  category: ExpenseCategory;
  description: string;
  vendor: string;
  amount: number;
  method: ExpenseMethod;
  project_id: string | null;
  reference: string;
  recorded_by: string;
  recorded_by_id: string;
  created_at: string;
};

export const announcements = table<Announcement>("announcements");
export const expenses = table<Expense>("expenses");

/** Announcements this team member should see: company-wide + their department. Managers see all. */
export async function announcementsFor(user: SafeUser, limit = 20) {
  const all = await announcements.find({}, { order: "created_at", desc: true, limit: 200 });
  const mine = isManager(user) ? all : all.filter((a) => !a.department || a.department === user.department);
  return mine.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.created_at.localeCompare(a.created_at)).slice(0, limit);
}
