import Link from "next/link";
import { requireManager } from "@/lib/auth";
import { isStaff, users } from "@/lib/users";
import { leadsDb } from "@/lib/db";
import { PROJECT_STATUSES, PROJECT_STATUS_LABELS } from "@/lib/projects";
import { services } from "@/lib/site";
import { NewProjectForm } from "@/components/ProjectForms";

export default async function NewProjectPage({ searchParams }: PageProps<"/admin/projects/new">) {
  await requireManager();
  const sp = await searchParams;
  const clientId = typeof sp.client === "string" ? sp.client : "";
  const leadId = typeof sp.lead === "string" ? sp.lead : "";
  const all = await users.find({}, { order: "name" });
  const lead = leadId ? await leadsDb.get(leadId) : null;
  const clients = all.filter((u) => u.role === "client" && u.status !== "disabled");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/admin/projects" className="text-sm font-medium text-ink/55 hover:text-brand-700">← Projects</Link>
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">New project</h1>
        {lead && <p className="mt-1 text-ink/60">From lead <span className="font-mono">{lead.reference}</span> — it will be marked as Won.</p>}
      </div>
      {clients.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center ring-1 ring-black/5">
          <p className="text-ink/70">Create a client account first.</p>
          <Link href="/admin/clients" className="mt-4 inline-flex rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white">Go to Clients</Link>
        </div>
      ) : (
        <div className="rounded-3xl bg-white p-6 ring-1 ring-black/5 sm:p-8">
          <NewProjectForm
            clients={clients.map((c) => ({ id: c.id, label: c.company ? `${c.name} — ${c.company}` : c.name }))}
            staff={all.filter((u) => isStaff(u) && u.status !== "disabled").map((u) => ({ id: u.id, label: u.name }))}
            services={services.map((s) => ({ id: s.id, label: s.name }))}
            statuses={PROJECT_STATUSES.map((s) => ({ id: s, label: PROJECT_STATUS_LABELS[s] }))}
            defaults={{
              client_id: clientId,
              lead_id: lead?.id ?? "",
              title: lead ? `${lead.company || lead.name} — ${lead.services.map((id) => services.find((s) => s.id === id)?.name).join(" & ")}` : "",
              description: lead?.message ?? "",
              services: lead?.services ?? [],
              due_date: lead?.deadline ?? "",
            }}
          />
        </div>
      )}
    </div>
  );
}
