import { userWithRole } from "@/lib/auth";
import { INVOICE_KIND_LABELS, INVOICE_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, invoices, outstanding, payments } from "@/lib/billing";
import { projects } from "@/lib/projects";
import { users } from "@/lib/users";
import { EXPENSE_CATEGORIES, EXPENSE_METHODS, expenses } from "@/lib/ops";

function cell(v: string | number | null | undefined) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formulas
  return `"${s.replace(/"/g, '""')}"`;
}
const ngn = (kobo: number) => (kobo / 100).toFixed(2);

export async function GET(request: Request) {
  if (!(await userWithRole(["super_admin", "admin"]))) return new Response("Unauthorized", { status: 401 });
  const t = new URL(request.url).searchParams.get("type");
  const type = t === "payments" || t === "expenses" ? t : "invoices";
  const [projs, clients] = await Promise.all([projects.find({}), users.find({ role: "client" })]);
  const project = new Map(projs.map((p) => [p.id, p]));
  const client = new Map(clients.map((c) => [c.id, c]));

  let header: string[];
  let rows: (string | number | null)[][];
  if (type === "invoices") {
    const all = await invoices.find({}, { order: "created_at", desc: true });
    header = ["Invoice", "Issued", "Due", "Type", "Status", "Client", "Company", "Project", "Title", "Amount (NGN)", "Paid (NGN)", "Outstanding (NGN)", "Paid at"];
    rows = all.map((i) => [
      i.reference, i.created_at, i.due_date, INVOICE_KIND_LABELS[i.kind], INVOICE_STATUS_LABELS[i.status],
      client.get(i.client_id)?.name ?? "", client.get(i.client_id)?.company ?? "", project.get(i.project_id)?.reference ?? "", i.title,
      ngn(i.amount), ngn(i.amount_paid), ngn(outstanding(i)), i.paid_at,
    ]);
  } else if (type === "expenses") {
    const all = await expenses.find({}, { order: "spent_on", desc: true });
    header = ["Date", "Category", "Description", "Paid to", "Amount (NGN)", "Method", "Project", "Reference", "Recorded by", "Recorded at"];
    rows = all.map((e) => [
      e.spent_on, EXPENSE_CATEGORIES[e.category], e.description, e.vendor, ngn(e.amount), EXPENSE_METHODS[e.method],
      e.project_id ? project.get(e.project_id)?.reference ?? "" : "", e.reference, e.recorded_by, e.created_at,
    ]);
  } else {
    const [all, invs] = await Promise.all([payments.find({}, { order: "created_at", desc: true }), invoices.find({})]);
    const inv = new Map(invs.map((i) => [i.id, i]));
    header = ["Receipt", "Status", "Amount (NGN)", "Method", "Paid on", "Confirmed at", "Confirmed by", "Invoice", "Client", "Project", "Provider ref", "Client note", "Admin note"];
    rows = all.map((p) => [
      p.receipt_number, PAYMENT_STATUS_LABELS[p.status], ngn(p.amount), PAYMENT_METHOD_LABELS[p.method], p.paid_on, p.verified_at, p.verified_by,
      inv.get(p.invoice_id)?.reference ?? "", client.get(p.client_id)?.name ?? "", project.get(p.project_id)?.reference ?? "",
      p.provider_reference, p.payer_note, p.admin_note,
    ]);
  }
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mg-${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
