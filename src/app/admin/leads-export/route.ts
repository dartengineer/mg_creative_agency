import { userWithRole } from "@/lib/auth";
import { leadsDb } from "@/lib/db";
import { LEAD_STATUS_LABELS } from "@/lib/leads";
import { getService } from "@/lib/site";

function cell(v: string | null | undefined) {
  let s = v ?? "";
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formulas
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  if (!(await userWithRole(["super_admin", "admin"]))) return new Response("Unauthorized", { status: 401 });
  const sp = new URL(request.url).searchParams;
  const leads = await leadsDb.list({
    q: sp.get("q") ?? undefined,
    type: sp.get("type") ?? undefined,
    status: sp.get("status") ?? undefined,
    service: sp.get("service") ?? undefined,
    sort: sp.get("sort") === "oldest" ? "oldest" : "newest",
  });
  const header = ["Reference", "Received", "Type", "Stage", "Name", "Email", "Phone", "Company", "Services", "Subject", "Message", "Budget", "Timeline", "Deadline", "References", "Source"];
  const rows = leads.map((l) => [
    l.reference, l.created_at, l.type, LEAD_STATUS_LABELS[l.status], l.name, l.email, l.phone, l.company,
    l.services.map((s) => getService(s)?.name ?? s).join("; "), l.subject, l.message, l.budget, l.timeline,
    l.deadline ?? "", l.reference_links, l.source,
  ]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mg-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
