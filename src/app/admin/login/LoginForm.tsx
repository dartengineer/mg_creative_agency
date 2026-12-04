"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="password" className="text-sm font-semibold text-ink/85">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          className="mt-1.5 block w-full rounded-xl border-0 bg-paper px-4 py-3 ring-1 ring-inset ring-black/10 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600"
        />
      </div>
      {state?.error && <p className="text-sm font-medium text-rose-600" role="alert">{state.error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-full bg-brand-700 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
