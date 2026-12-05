"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * Like useActionState, but submits through onSubmit so React does NOT
 * auto-reset the form afterwards — a validation error keeps what was typed.
 * Remount the form (change its `key`) when you do want it cleared.
 */
export function useFormAction<S>(fn: (prev: Awaited<S>, fd: FormData) => S | Promise<S>, initial: Awaited<S>) {
  const [state, action, pending] = useActionState(fn, initial);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(fd));
  };
  return [state, onSubmit, pending] as const;
}
