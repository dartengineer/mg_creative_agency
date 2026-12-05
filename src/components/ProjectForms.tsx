"use client";

import { useFormAction } from "./useFormAction";
import { createProjectAction, updateProjectDetails } from "@/lib/portal-actions";
import { Feedback, fieldCls } from "./AccountForms";

type Opt = { id: string; label: string };

function ServicesPicker({ services, selected }: { services: Opt[]; selected: string[] }) {
  return (
    <fieldset>
      <legend className="text-xs font-medium text-ink/60">Services</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {services.map((s) => (
          <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-full bg-slate-50 px-3 py-1.5 text-sm ring-1 ring-black/10 has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-600">
            <input type="checkbox" name="services" value={s.id} defaultChecked={selected.includes(s.id)} className="accent-brand-700" />
            {s.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function NewProjectForm({
  clients,
  staff,
  services,
  statuses,
  defaults,
}: {
  clients: Opt[];
  staff: Opt[];
  services: Opt[];
  statuses: Opt[];
  defaults: { client_id: string; lead_id: string; title: string; description: string; services: string[]; due_date: string };
}) {
  const [state, onSubmit, pending] = useFormAction(createProjectAction, null);
  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <input type="hidden" name="lead_id" value={defaults.lead_id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-medium text-ink/60">
          Client
          <select name="client_id" defaultValue={defaults.client_id} required className={fieldCls}>
            <option value="">Select a client…</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label className="block text-xs font-medium text-ink/60">
          Project title
          <input name="title" required defaultValue={defaults.title} placeholder="e.g. GlowCo launch film" className={fieldCls} />
        </label>
      </div>
      <ServicesPicker services={services} selected={defaults.services} />
      <label className="block text-xs font-medium text-ink/60">
        Description / brief (visible to the client)
        <textarea name="description" rows={5} defaultValue={defaults.description} className={`${fieldCls} resize-y`} />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-xs font-medium text-ink/60">
          Status
          <select name="status" defaultValue="awaiting_deposit" className={fieldCls}>
            {statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <label className="block text-xs font-medium text-ink/60">
          Start date
          <input type="date" name="start_date" className={fieldCls} />
        </label>
        <label className="block text-xs font-medium text-ink/60">
          Due date
          <input type="date" name="due_date" defaultValue={defaults.due_date} className={fieldCls} />
        </label>
      </div>
      <fieldset>
        <legend className="text-xs font-medium text-ink/60">Assign team members</legend>
        {staff.length === 0 ? (
          <p className="mt-2 text-sm text-ink/45">No team members yet — invite them from the Team page.</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {staff.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-full bg-slate-50 px-3 py-1.5 text-sm ring-1 ring-black/10 has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-600">
                <input type="checkbox" name="members" value={s.id} className="accent-brand-700" />
                {s.label}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <label className="flex items-center gap-2 text-sm text-ink/75">
        <input type="checkbox" name="standard_milestones" defaultChecked className="size-4 accent-brand-700" />
        Add standard milestones (Brief confirmed → Deposit → Concepts → Revisions → Final delivery)
      </label>
      <div className="flex items-center gap-3 border-t border-black/5 pt-5">
        <button disabled={pending} className="rounded-xl bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60">
          {pending ? "Creating…" : "Create project"}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function ProjectDetailsForm({
  project,
  services,
}: {
  project: { id: string; title: string; description: string; services: string[]; start_date: string | null; due_date: string | null };
  services: Opt[];
}) {
  const [state, onSubmit, pending] = useFormAction(updateProjectDetails, null);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="project_id" value={project.id} />
      <label className="block text-xs font-medium text-ink/60">
        Title
        <input name="title" defaultValue={project.title} required className={fieldCls} />
      </label>
      <ServicesPicker services={services} selected={project.services} />
      <label className="block text-xs font-medium text-ink/60">
        Description (visible to the client)
        <textarea name="description" rows={4} defaultValue={project.description} className={`${fieldCls} resize-y`} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs font-medium text-ink/60">
          Start
          <input type="date" name="start_date" defaultValue={project.start_date ?? ""} className={fieldCls} />
        </label>
        <label className="block text-xs font-medium text-ink/60">
          Due
          <input type="date" name="due_date" defaultValue={project.due_date ?? ""} className={fieldCls} />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">Save details</button>
        <Feedback state={state} />
      </div>
    </form>
  );
}
