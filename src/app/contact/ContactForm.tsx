"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { emptyLead, validateLead, type LeadInput } from "@/lib/leads";
import { FieldError, FieldLabel, Honeypot, inputCls } from "@/components/form";
import { submitLead } from "../start-a-project/actions";

export function ContactForm() {
  const router = useRouter();
  const [form, setForm] = useState<LeadInput>({ ...emptyLead, type: "contact" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const honeypot = useRef<HTMLInputElement>(null);

  function set(key: "name" | "email" | "phone" | "subject" | "message", value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors(({ [key]: _gone, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const { errors } = validateLead(form);
    setErrors(errors);
    if (Object.keys(errors).length) return;
    setMessage("");
    startTransition(async () => {
      const res = await submitLead({ ...form, website: honeypot.current?.value ?? "" });
      if (res.ok) router.push(`/start-a-project/thanks?ref=${encodeURIComponent(res.reference)}`);
      else {
        setMessage(res.message);
        if (res.errors) setErrors(res.errors);
      }
    });
  }

  const field = (id: "name" | "email" | "phone" | "subject", label: string, type = "text", optional = false, autoComplete?: string) => (
    <div>
      <FieldLabel htmlFor={id} optional={optional}>{label}</FieldLabel>
      <input id={id} type={type} value={form[id]} autoComplete={autoComplete} onChange={(e) => set(id, e.target.value)} aria-invalid={!!errors[id]} className={inputCls(errors[id])} />
      <FieldError error={errors[id]} />
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="relative space-y-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-10">
      <Honeypot inputRef={honeypot} />
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", "Name", "text", false, "name")}
        {field("email", "Email", "email", false, "email")}
        {field("phone", "Phone / WhatsApp", "tel", true, "tel")}
        {field("subject", "Subject")}
      </div>
      <div>
        <FieldLabel htmlFor="message">Message</FieldLabel>
        <textarea id="message" rows={6} value={form.message} onChange={(e) => set("message", e.target.value)} aria-invalid={!!errors.message} className={`${inputCls(errors.message)} resize-y`} maxLength={5000} />
        <FieldError error={errors.message} />
      </div>
      {message && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">{message}</p>}
      <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-7 py-3.5 font-semibold text-white transition hover:bg-brand-600 disabled:opacity-60">
        {pending && <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
