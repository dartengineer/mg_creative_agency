"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BUDGET_OPTIONS, SOURCE_OPTIONS, TIMELINE_OPTIONS, services } from "@/lib/site";
import { emptyLead, validateLead, type LeadInput } from "@/lib/leads";
import { FieldError, FieldLabel, Honeypot, inputCls } from "@/components/form";
import { submitLead } from "./actions";

export function ProjectForm({ initialService }: { initialService: string }) {
  const router = useRouter();
  const [form, setForm] = useState<LeadInput>({
    ...emptyLead,
    type: "project",
    services: initialService ? [initialService] : [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const honeypot = useRef<HTMLInputElement>(null);

  function set<K extends keyof LeadInput>(key: K, value: LeadInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors(({ [key]: _gone, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const { errors } = validateLead(form);
    setErrors(errors);
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => document.querySelector("[data-error='true']")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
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

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={onSubmit} noValidate className="relative space-y-8">
      <Honeypot inputRef={honeypot} />

      <Section n={1} title="What do you need?" sub="Select every service that applies.">
        <div data-error={!!errors.services} className="grid gap-3 sm:grid-cols-2">
          {services.map((s) => {
            const on = form.services.includes(s.id);
            return (
              <label
                key={s.id}
                className={`flex cursor-pointer items-start gap-4 rounded-2xl p-4 ring-1 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600 ${
                  on ? "bg-brand-50 ring-2 ring-brand-600" : "ring-black/10 hover:bg-paper"
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => set("services", on ? form.services.filter((x) => x !== s.id) : [...form.services, s.id])}
                />
                <span className={`size-10 shrink-0 rounded-xl bg-gradient-to-br ${s.accent}`} />
                <span className="min-w-0">
                  <span className="block font-display font-semibold text-brand-900">{s.name}</span>
                  <span className="mt-0.5 block text-sm text-ink/55">{s.summary}</span>
                </span>
                <span className={`ml-auto grid size-5 shrink-0 place-items-center rounded-md ring-1 ${on ? "bg-brand-700 text-white ring-brand-700" : "ring-black/20"}`}>
                  {on && "✓"}
                </span>
              </label>
            );
          })}
        </div>
        <FieldError error={errors.services} />
      </Section>

      <Section n={2} title="Tell us about the project" sub="The more context, the better our proposal.">
        <div className="space-y-6">
          <div data-error={!!errors.message}>
            <FieldLabel htmlFor="message">Project description</FieldLabel>
            <textarea
              id="message"
              rows={6}
              value={form.message}
              onChange={(e) => set("message", e.target.value)}
              placeholder="What are you working on, who is it for, and what should the finished work achieve?"
              className={`${inputCls(errors.message)} resize-y`}
              maxLength={5000}
            />
            <FieldError error={errors.message} />
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            <div data-error={!!errors.budget}>
              <FieldLabel htmlFor="budget" optional>Budget range</FieldLabel>
              <select id="budget" value={form.budget} onChange={(e) => set("budget", e.target.value)} className={inputCls(errors.budget)}>
                <option value="">Prefer not to say</option>
                {BUDGET_OPTIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
              <FieldError error={errors.budget} />
            </div>
            <div data-error={!!errors.timeline}>
              <FieldLabel htmlFor="timeline">Timeline</FieldLabel>
              <select id="timeline" value={form.timeline} onChange={(e) => set("timeline", e.target.value)} className={inputCls(errors.timeline)}>
                <option value="">Select…</option>
                {TIMELINE_OPTIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
              <FieldError error={errors.timeline} />
            </div>
            <div>
              <FieldLabel htmlFor="deadline" optional>Hard deadline</FieldLabel>
              <input id="deadline" type="date" min={today} value={form.deadline} onChange={(e) => set("deadline", e.target.value)} className={inputCls()} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="reference_links" optional>References & links</FieldLabel>
            <textarea
              id="reference_links"
              rows={3}
              value={form.reference_links}
              onChange={(e) => set("reference_links", e.target.value)}
              placeholder={"Your website, brand you admire, Google Drive folder with files… (one per line)"}
              className={`${inputCls()} resize-y`}
            />
            <p className="mt-1.5 text-xs text-ink/50">Share large files via Google Drive, Dropbox or WeTransfer links.</p>
          </div>
        </div>
      </Section>

      <Section n={3} title="Your details" sub="So we can send you a proposal.">
        <div className="grid gap-6 sm:grid-cols-2">
          <Text id="name" label="Full name" value={form.name} onChange={(v) => set("name", v)} error={errors.name} autoComplete="name" />
          <Text id="company" label="Company / brand" optional value={form.company} onChange={(v) => set("company", v)} autoComplete="organization" />
          <Text id="email" label="Email" type="email" value={form.email} onChange={(v) => set("email", v)} error={errors.email} autoComplete="email" />
          <Text id="phone" label="Phone / WhatsApp" type="tel" value={form.phone} onChange={(v) => set("phone", v)} error={errors.phone} autoComplete="tel" placeholder="+234 801 234 5678" />
          <div className="sm:col-span-2 sm:max-w-sm">
            <FieldLabel htmlFor="source" optional>How did you hear about us?</FieldLabel>
            <select id="source" value={form.source} onChange={(e) => set("source", e.target.value)} className={inputCls()}>
              <option value="">Select…</option>
              {SOURCE_OPTIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
        </div>
      </Section>

      {message && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {message}
        </p>
      )}

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="max-w-md text-sm text-ink/55">
          By sending this brief you agree that we may contact you about your project. See our{" "}
          <a href="/privacy" className="font-medium text-brand-700 underline underline-offset-2">privacy notice</a>.
        </p>
        <button
          disabled={pending}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-700 px-7 py-3.5 font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:opacity-60"
        >
          {pending && <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
          {pending ? "Sending…" : "Send project brief →"}
        </button>
      </div>
    </form>
  );
}

function Section({ n, title, sub, children }: { n: number; title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-10">
      <div className="mb-7 flex items-start gap-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 font-display font-bold text-brand-700">{n}</span>
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-brand-900">{title}</h2>
          <p className="mt-1 text-ink/55">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Text({
  id,
  label,
  value,
  onChange,
  error,
  optional,
  type = "text",
  ...rest
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  optional?: boolean;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  return (
    <div data-error={!!error}>
      <FieldLabel htmlFor={id} optional={optional}>{label}</FieldLabel>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} className={inputCls(error)} {...rest} />
      <FieldError error={error} />
    </div>
  );
}
