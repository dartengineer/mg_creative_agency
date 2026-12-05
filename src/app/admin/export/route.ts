import { userWithRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { STATUS_LABELS, commonQuestions, departments, getDepartment } from "@/lib/internship";
import type { AnswerValue } from "@/lib/validation";

function cell(v: AnswerValue | null | undefined) {
  let s = Array.isArray(v) ? v.join("; ") : (v ?? "");
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  if (!(await userWithRole(["super_admin", "admin"]))) return new Response("Unauthorized", { status: 401 });

  const sp = new URL(request.url).searchParams;
  const apps = await db.list({
    q: sp.get("q") ?? undefined,
    department: sp.get("department") ?? undefined,
    status: sp.get("status") ?? undefined,
    sort: sp.get("sort") === "oldest" ? "oldest" : "newest",
  });

  // Department questions: if filtered to one department, give each its own column;
  // otherwise include every department's questions, prefixed by department.
  const deptList = sp.get("department") ? departments.filter((d) => d.id === sp.get("department")) : departments;
  const deptCols = deptList.flatMap((d) =>
    d.questions.map((q) => ({ dept: d.id, id: q.id, label: deptList.length > 1 ? `[${d.short}] ${q.label}` : q.label })),
  );

  const header = [
    "Reference", "Submitted", "Status", "Interview", "Department", "Second preference",
    "Full name", "Email", "Phone", "City", "State", "Current status",
    ...commonQuestions.map((q) => q.label),
    ...deptCols.map((c) => c.label),
  ];

  const rows = apps.map((a) => [
    a.reference, a.created_at, STATUS_LABELS[a.status], a.interview_at ?? "",
    getDepartment(a.department)?.name ?? a.department, getDepartment(a.second_department)?.name ?? "",
    a.full_name, a.email, a.phone, a.city, a.state, a.current_status,
    ...commonQuestions.map((q) => a.common_answers?.[q.id]),
    ...deptCols.map((c) => (a.department === c.dept ? a.department_answers?.[c.id] : "")),
  ]);

  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mg-internship-applications-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
