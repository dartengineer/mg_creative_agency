import { userWithRole } from "@/lib/auth";
import { isoDay } from "@/lib/format";
import { buildReport, resolvePeriod } from "@/lib/reports";

function cell(v: string | number | null | undefined) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s) && !/^-\d+(\.\d+)?$/.test(s)) s = `'${s}`; // neutralise formulas (plain negative numbers are fine)
  return `"${s.replace(/"/g, '""')}"`;
}
const ngn = (kobo: number) => (kobo / 100).toFixed(2);

export async function GET(request: Request) {
  if (!(await userWithRole(["super_admin", "admin"]))) return new Response("Unauthorized", { status: 401 });
  const sp = new URL(request.url).searchParams;
  const today = isoDay();
  const period = resolvePeriod({ period: sp.get("period") ?? undefined, from: sp.get("from") ?? undefined, to: sp.get("to") ?? undefined }, today);
  const r = await buildReport(period.from, period.to, today);
  const section = ["summary", "monthly", "leads", "projects", "workload", "applications"].includes(sp.get("section") ?? "") ? sp.get("section")! : "summary";

  let rows: (string | number | null)[][];
  switch (section) {
    case "monthly":
      rows = [["Month", "Received (NGN)", "Spent (NGN)", "Net (NGN)", "New enquiries", "Won"], ...r.monthly.map((m) => [m.month, ngn(m.received), ngn(m.spent), ngn(m.net), m.leads, m.won])];
      break;
    case "leads":
      rows = [
        ["Measure", "Value"],
        ["New enquiries", r.leads.total], ["Project briefs", r.leads.projectBriefs], ["Contact messages", r.leads.contacts],
        ["Became clients", r.leads.won], ["Conversion %", r.leads.conversion], ["Win rate %", r.leads.winRate], ["Won in period (any enquiry date)", r.leads.wonInPeriod],
        [], ["Current stage", "Enquiries"], ...r.leads.byStatus.map((x) => [x.label, x.count]),
        [], ["Service", "Enquiries"], ...r.leads.byService.map((x) => [x.label, x.count]),
        [], ["Source", "Enquiries"], ...r.leads.bySource.map((x) => [x.label, x.count]),
      ];
      break;
    case "projects":
      rows = [
        ["Reference", "Project", "Client", "Status", "Contract (NGN)", "Invoiced (NGN)", "Paid (NGN)", "Outstanding (NGN)", "Expenses (NGN)", "Deliverables released", "Deliverables", "Due"],
        ...r.projectRows.map((x) => [x.reference, x.title, x.client, x.status, ngn(x.contract), ngn(x.invoiced), ngn(x.paid), ngn(x.outstanding), ngn(x.spent), x.released, x.deliverables, x.due]),
      ];
      break;
    case "workload":
      rows = [
        ["Person", "Department", "Open", "Overdue", "Done in period", "Done on time"],
        ...r.workload.map((w) => [w.name, w.department, w.open, w.overdue, w.done, w.onTime]),
        [], ["Department", "People", "Open", "Overdue", "Done in period"],
        ...r.deptWorkload.map((d) => [d.department, d.people, d.open, d.overdue, d.done]),
      ];
      break;
    case "applications":
      rows = [["Department", "Total", ...r.applications.stages.map((s) => s.label)], ...r.applications.rows.map((x) => [x.department, x.total, ...x.byStage])];
      break;
    default:
      rows = [
        ["MG Creative Agency report", `${period.from} to ${period.to}`],
        [],
        ["Received (NGN)", ngn(r.money.received)], ["Deposits (NGN)", ngn(r.money.deposits)], ["Balances (NGN)", ngn(r.money.balances)], ["Other income (NGN)", ngn(r.money.otherIncome)],
        ["Spent (NGN)", ngn(r.money.spent)], ["Net (NGN)", ngn(r.money.net)], ["Invoiced in period (NGN)", ngn(r.money.invoicedInPeriod)],
        ["Quotes accepted (NGN)", ngn(r.money.wonValue)], ["Outstanding now (NGN)", ngn(r.money.outstanding)],
        [],
        ["New enquiries", r.leads.total], ["Became clients", r.leads.won], ["Conversion %", r.leads.conversion],
        ["Active projects", r.projects.active], ["Projects started", r.projects.started], ["Projects completed", r.projects.completed],
        ["Overdue projects", r.projects.overdue], ["Paused projects", r.projects.paused],
        ["Internship applications", r.applications.total],
        [], ["Expense category", "Amount (NGN)"], ...r.money.expenseByCategory.map((e) => [e.label, ngn(e.amount)]),
      ];
  }
  const csv = "﻿" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mg-report-${section}-${period.from}-to-${period.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
