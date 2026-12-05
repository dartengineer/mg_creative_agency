"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendMessage } from "@/lib/portal-actions";

export function MessageComposer({ projectId, internal = false, placeholder }: { projectId: string; internal?: boolean; placeholder: string }) {
  const [state, action, pending] = useActionState(sendMessage, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <input type="hidden" name="project_id" value={projectId} />
      {internal && <input type="hidden" name="internal" value="1" />}
      <textarea
        name="body"
        rows={2}
        required
        maxLength={4000}
        placeholder={placeholder}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) formRef.current?.requestSubmit();
        }}
        className={`min-h-[3rem] flex-1 resize-y rounded-xl border-0 px-4 py-3 text-[15px] ring-1 ring-inset focus:outline-none focus:ring-2 ${
          internal ? "bg-amber-50/60 ring-amber-200 focus:ring-amber-500" : "bg-slate-50 ring-black/10 focus:bg-white focus:ring-brand-600"
        }`}
      />
      <button
        disabled={pending}
        className={`shrink-0 rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 ${internal ? "bg-amber-600 hover:bg-amber-500" : "bg-brand-700 hover:bg-brand-600"}`}
      >
        {pending ? "Sending…" : internal ? "Post note" : "Send"}
      </button>
      {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
    </form>
  );
}
