"use client";

import { useActionState } from "react";
import { useFormAction } from "./useFormAction";
import {
  changeMyPassword,
  createClientAccount,
  inviteStaff,
  issueLink,
  updateClient,
  updateMyProfile,
  type ActionState,
} from "@/lib/portal-actions";
import { LinkCard } from "./LinkCard";

export const fieldCls =
  "mt-1 block w-full rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600";
const btn = "rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60";

export function Field({ label, name, type = "text", defaultValue, required, placeholder, autoComplete }: { label: string; name: string; type?: string; defaultValue?: string; required?: boolean; placeholder?: string; autoComplete?: string }) {
  return (
    <label className="block text-xs font-medium text-ink/60">
      {label}
      <input name={name} type={type} defaultValue={defaultValue} required={required} placeholder={placeholder} autoComplete={autoComplete} className={fieldCls} />
    </label>
  );
}

export function Feedback({ state }: { state: ActionState }) {
  if (state?.error) return <p className="text-sm font-medium text-rose-600" role="alert">{state.error}</p>;
  if (state?.ok && !state.link) return <p className="text-sm font-medium text-emerald-700">{state.ok}</p>;
  return null;
}

export function NewClientForm({
  lead,
  compact,
  existing,
}: {
  lead?: { id: string; name: string; email: string; phone: string; company: string };
  compact?: boolean;
  /** Client account that already exists for this lead (after creation the page re-renders with this set). */
  existing?: { id: string; name: string };
}) {
  const [state, onSubmit, pending] = useFormAction(createClientAccount, null);
  if (state?.link)
    return (
      <div className="space-y-3">
        <p className="text-sm font-semibold text-ink">{state.ok}</p>
        <LinkCard link={state.link} name={lead?.name} email={lead?.email} phone={lead?.phone} />
        <div className="flex flex-wrap gap-2">
          <a href={`/admin/projects/new?client=${state.id}${lead ? `&lead=${lead.id}` : ""}`} className={btn}>Create a project for this client →</a>
          <a href={`/admin/clients/${state.id}`} className="rounded-xl px-5 py-2.5 text-sm font-semibold text-brand-700 ring-1 ring-black/10">Open client</a>
        </div>
      </div>
    );
  if (existing)
    return (
      <div className="space-y-3">
        <p className="text-sm text-ink/70">{existing.name} already has a client account.</p>
        <a href={`/admin/projects/new?client=${existing.id}${lead ? `&lead=${lead.id}` : ""}`} className={`${btn} inline-flex`}>Create project →</a>
      </div>
    );
  return (
    <form onSubmit={onSubmit} className={`grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>
      {lead && <input type="hidden" name="lead_id" value={lead.id} />}
      <Field label="Full name" name="name" required defaultValue={lead?.name} />
      <Field label="Email" name="email" type="email" required defaultValue={lead?.email} />
      <Field label="Phone / WhatsApp" name="phone" defaultValue={lead?.phone} />
      <Field label="Company / brand" name="company" defaultValue={lead?.company} />
      <div className={`flex flex-wrap items-center gap-3 ${compact ? "" : "sm:col-span-2"}`}>
        <button disabled={pending} className={btn}>{pending ? "Creating…" : "Create client account"}</button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function InviteStaffForm({ departments }: { departments: { id: string; name: string }[] }) {
  const [state, onSubmit, pending] = useFormAction(inviteStaff, null);
  return (
    <div className="space-y-4">
      <form key={state?.link ?? "new"} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <Field label="Full name" name="name" required />
        <Field label="Email" name="email" type="email" required />
        <label className="block text-xs font-medium text-ink/60">
          Role
          <select name="role" defaultValue="staff" className={fieldCls}>
            <option value="staff">Staff / Intern</option>
            <option value="lead">Department Lead</option>
            <option value="admin">Management / Admin</option>
            <option value="super_admin">Super Administrator</option>
          </select>
        </label>
        <label className="block text-xs font-medium text-ink/60">
          Department
          <select name="department" defaultValue="" className={fieldCls}>
            <option value="">— None —</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <button disabled={pending} className={btn}>{pending ? "Inviting…" : "Create invite"}</button>
      </form>
      <Feedback state={state} />
      {state?.link && <LinkCard link={state.link} />}
    </div>
  );
}

export function IssueLinkButton({ userId, label = "New sign-in link", name, email, phone }: { userId: string; label?: string; name?: string; email?: string; phone?: string }) {
  const [state, action, pending] = useActionState(issueLink, null);
  return (
    <div className="space-y-3">
      <form action={action}>
        <input type="hidden" name="user_id" value={userId} />
        <button disabled={pending} className="rounded-xl px-4 py-2 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50 disabled:opacity-60">
          {pending ? "Creating…" : label}
        </button>
      </form>
      {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
      {state?.link && <LinkCard link={state.link} name={name} email={email} phone={phone} />}
    </div>
  );
}

export function ClientDetailsForm({ user }: { user: { id: string; name: string; phone: string; company: string } }) {
  const [state, onSubmit, pending] = useFormAction(updateClient, null);
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input type="hidden" name="user_id" value={user.id} />
      <Field label="Full name" name="name" defaultValue={user.name} required />
      <Field label="Phone / WhatsApp" name="phone" defaultValue={user.phone} />
      <Field label="Company / brand" name="company" defaultValue={user.company} />
      <div className="flex items-center gap-3">
        <button disabled={pending} className={btn}>Save</button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function ProfileForm({ user }: { user: { name: string; phone: string; company: string; role: string } }) {
  const [state, onSubmit, pending] = useFormAction(updateMyProfile, null);
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Field label="Full name" name="name" defaultValue={user.name} required autoComplete="name" />
      <Field label="Phone / WhatsApp" name="phone" defaultValue={user.phone} autoComplete="tel" />
      {user.role === "client" && <Field label="Company / brand" name="company" defaultValue={user.company} autoComplete="organization" />}
      <div className="flex items-center gap-3">
        <button disabled={pending} className={btn}>Save profile</button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changeMyPassword, null);
  return (
    <form action={action} className="space-y-3">
      <Field label="Current password" name="current" type="password" required autoComplete="current-password" />
      <Field label="New password" name="password" type="password" required autoComplete="new-password" />
      <Field label="Confirm new password" name="confirm" type="password" required autoComplete="new-password" />
      <p className="text-xs text-ink/45">At least 8 characters, with a letter and a number.</p>
      <div className="flex items-center gap-3">
        <button disabled={pending} className={btn}>Change password</button>
        <Feedback state={state} />
      </div>
    </form>
  );
}
