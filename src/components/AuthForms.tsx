"use client";

import { useFormAction } from "./useFormAction";
import { acceptInvite, setupFirstAdmin, signIn, type FormState } from "@/lib/auth-actions";

const inputCls =
  "mt-1.5 block w-full rounded-xl border-0 bg-paper px-4 py-3 ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600";

function Field({ label, name, type = "text", autoComplete, autoFocus }: { label: string; name: string; type?: string; autoComplete?: string; autoFocus?: boolean }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm font-semibold text-ink/85">{label}</label>
      <input id={name} name={name} type={type} required autoComplete={autoComplete} autoFocus={autoFocus} className={inputCls} />
    </div>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button disabled={pending} className="w-full rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:opacity-60">
      {pending ? "Please wait…" : children}
    </button>
  );
}

function ErrorLine({ state }: { state: FormState }) {
  return state?.error ? <p className="text-sm font-medium text-rose-600" role="alert">{state.error}</p> : null;
}

export function SignInForm({ next }: { next?: string }) {
  const [state, onSubmit, pending] = useFormAction(signIn, null);
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" name="email" type="email" autoComplete="email" autoFocus />
      <Field label="Password" name="password" type="password" autoComplete="current-password" />
      <ErrorLine state={state} />
      <Submit pending={pending}>Sign in</Submit>
    </form>
  );
}

export function SetupForm() {
  const [state, onSubmit, pending] = useFormAction(setupFirstAdmin, null);
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <Field label="Setup key (your ADMIN_PASSWORD)" name="key" type="password" autoFocus />
      <Field label="Your full name" name="name" autoComplete="name" />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field label="Choose a password" name="password" type="password" autoComplete="new-password" />
      <p className="text-xs text-ink/50">At least 8 characters, with a letter and a number.</p>
      <ErrorLine state={state} />
      <Submit pending={pending}>Create Super Administrator</Submit>
    </form>
  );
}

export function InviteForm({ token }: { token: string }) {
  const [state, onSubmit, pending] = useFormAction(acceptInvite, null);
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <input type="hidden" name="token" value={token} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" autoFocus />
      <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" />
      <p className="text-xs text-ink/50">At least 8 characters, with a letter and a number.</p>
      <ErrorLine state={state} />
      <Submit pending={pending}>Save password & continue</Submit>
    </form>
  );
}
