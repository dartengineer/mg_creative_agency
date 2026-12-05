"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CURRENT_STATUS_OPTIONS,
  commonQuestions,
  departments,
  getDepartment,
  programme,
  type Question,
} from "@/lib/internship";
import {
  emptyApplication,
  validateApplication,
  type AnswerValue,
  type ApplicationInput,
  type FieldErrors,
  type Step,
} from "@/lib/validation";
import { submitApplication } from "./actions";

const DRAFT_KEY = "mg-internship-draft-v1";

const STEPS: { id: Step; label: string }[] = [
  { id: "department", label: "Department" },
  { id: "personal", label: "About you" },
  { id: "common", label: "General questions" },
  { id: "department_questions", label: "Department questions" },
  { id: "review", label: "Review & submit" },
];

function omit(errors: FieldErrors, key: string) {
  if (!(key in errors)) return errors;
  const next = { ...errors };
  delete next[key];
  return next;
}

function stepForError(key: string) {
  if (key === "department" || key === "second_department") return 0;
  if (key.startsWith("common.")) return 2;
  if (key.startsWith("dept.")) return 3;
  if (key === "consent") return 4;
  return 1;
}

export function ApplicationForm({ initialDepartment }: { initialDepartment: string }) {
  const router = useRouter();
  const [form, setForm] = useState<ApplicationInput>({ ...emptyApplication, department: initialDepartment });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverMessage, setServerMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [loaded, setLoaded] = useState(false);
  const honeypot = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // Restore a saved draft (client-only, after mount).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { form: ApplicationInput; step: number };
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
        setForm({ ...emptyApplication, ...draft.form, department: initialDepartment || draft.form.department });
        setStep(Math.min(draft.step ?? 0, STEPS.length - 1));
      }
    } catch {
      /* ignore corrupt drafts */
    }
    setLoaded(true);
  }, [initialDepartment]);

  useEffect(() => {
    if (loaded) localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, step }));
  }, [form, step, loaded]);

  const dept = getDepartment(form.department);

  function set<K extends keyof ApplicationInput>(key: K, value: ApplicationInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => omit(e, key));
  }

  function setAnswer(group: "common_answers" | "department_answers", id: string, value: AnswerValue) {
    setForm((f) => ({ ...f, [group]: { ...f[group], [id]: value } }));
    const key = `${group === "common_answers" ? "common" : "dept"}.${id}`;
    setErrors((e) => omit(e, key));
  }

  function scrollTop() {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function next() {
    const { errors } = validateApplication(form, [STEPS[step].id]);
    setErrors(errors);
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => document.querySelector("[data-error='true']")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    scrollTop();
  }

  function back() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
    scrollTop();
  }

  function submit() {
    const { errors } = validateApplication(form);
    if (Object.keys(errors).length) {
      setErrors(errors);
      setStep(Math.min(...Object.keys(errors).map(stepForError)));
      return;
    }
    setServerMessage("");
    startTransition(async () => {
      const res = await submitApplication({ ...form, website: honeypot.current?.value ?? "" });
      if (res.ok) {
        localStorage.removeItem(DRAFT_KEY);
        router.push(`/careers/apply/success?ref=${encodeURIComponent(res.reference)}`);
      } else {
        setServerMessage(res.message);
        if (res.errors && Object.keys(res.errors).length) {
          setErrors(res.errors);
          setStep(Math.min(...Object.keys(res.errors).map(stepForError)));
        }
      }
    });
  }

  return (
    <div ref={topRef} className="scroll-mt-6">
      {/* Progress */}
      <ol className="mb-8 grid grid-cols-5 gap-2" aria-label="Application progress">
        {STEPS.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              disabled={i > step}
              onClick={() => {
                setErrors({});
                setStep(i);
              }}
              className="group w-full text-left disabled:cursor-default"
              aria-current={i === step ? "step" : undefined}
            >
              <span
                className={`block h-1.5 rounded-full transition-colors ${
                  i < step ? "bg-brand-700" : i === step ? "bg-sun-400" : "bg-black/10"
                }`}
              />
              <span
                className={`mt-2 hidden text-xs font-medium sm:block ${i === step ? "text-brand-900" : "text-ink/45"}`}
              >
                {i + 1}. {s.label}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mb-6 text-sm font-medium text-ink/55 sm:hidden">
        Step {step + 1} of {STEPS.length} · {STEPS[step].label}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step === STEPS.length - 1) submit();
          else next();
        }}
        noValidate
        className="relative rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-10"
      >
        {/* Honeypot (hidden from humans) */}
        <div className="absolute -left-[9999px]" aria-hidden>
          <label>
            Website <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        {step === 0 && (
          <section>
            <StepHeading title="Which department are you applying for?" sub="Choose the one that fits you best." />
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Primary department">
              {departments.map((d) => {
                const active = form.department === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      if (form.department !== d.id) set("department_answers", {});
                      set("department", d.id);
                      if (form.second_department === d.id) set("second_department", "");
                    }}
                    className={`flex items-start gap-4 rounded-2xl p-4 text-left ring-1 transition ${
                      active ? "bg-brand-50 ring-2 ring-brand-600" : "ring-black/10 hover:bg-paper hover:ring-black/20"
                    }`}
                  >
                    <span className={`size-12 shrink-0 rounded-xl bg-gradient-to-br ${d.accent}`} />
                    <span>
                      <span className="block font-display font-semibold text-brand-900">{d.name}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-ink/60">{d.tools.join(", ")}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <ErrorText error={errors.department} />

            {programme.allowSecondPreference && (
              <div className="mt-8 max-w-md">
                <Label htmlFor="second_department" optional>
                  Second preference
                </Label>
                <select
                  id="second_department"
                  value={form.second_department}
                  onChange={(e) => set("second_department", e.target.value)}
                  className={inputCls(errors.second_department)}
                >
                  <option value="">No second preference</option>
                  {departments
                    .filter((d) => d.id !== form.department)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
                <ErrorText error={errors.second_department} />
              </div>
            )}
          </section>
        )}

        {step === 1 && (
          <section>
            <StepHeading title="About you" sub="So we know who you are and how to reach you." />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField id="full_name" label="Full name" value={form.full_name} onChange={(v) => set("full_name", v)} error={errors.full_name} autoComplete="name" className="sm:col-span-2" />
              <TextField id="email" label="Email address" type="email" value={form.email} onChange={(v) => set("email", v)} error={errors.email} autoComplete="email" />
              <TextField id="phone" label="Phone / WhatsApp number" type="tel" value={form.phone} onChange={(v) => set("phone", v)} error={errors.phone} autoComplete="tel" placeholder="+234 801 234 5678" />
              <TextField id="city" label="Current city" value={form.city} onChange={(v) => set("city", v)} error={errors.city} autoComplete="address-level2" />
              <TextField id="state" label="State" value={form.state} onChange={(v) => set("state", v)} error={errors.state} autoComplete="address-level1" />
              <fieldset className="sm:col-span-2" data-error={!!errors.current_status}>
                <legend className="mb-2 text-sm font-semibold text-ink/85">Current status</legend>
                <div className="flex flex-wrap gap-2">
                  {CURRENT_STATUS_OPTIONS.map((o) => (
                    <Chip key={o} type="radio" name="current_status" label={o} checked={form.current_status === o} onChange={() => set("current_status", o)} />
                  ))}
                </div>
                <ErrorText error={errors.current_status} />
              </fieldset>
            </div>
          </section>
        )}

        {step === 2 && (
          <section>
            <StepHeading title="General questions" sub="Be honest and specific — there are no wrong answers." />
            <div className="space-y-7">
              {commonQuestions.map((q) => (
                <QuestionField
                  key={q.id}
                  q={q}
                  idPrefix="common"
                  value={form.common_answers[q.id]}
                  onChange={(v) => setAnswer("common_answers", q.id, v)}
                  error={errors[`common.${q.id}`]}
                />
              ))}
            </div>
          </section>
        )}

        {step === 3 && dept && (
          <section>
            <StepHeading title={`${dept.name} questions`} sub="These help us understand your skills and where you want to grow." />
            <div className="space-y-7">
              {dept.questions.map((q) => (
                <QuestionField
                  key={`${dept.id}-${q.id}`}
                  q={q}
                  idPrefix="dept"
                  value={form.department_answers[q.id]}
                  onChange={(v) => setAnswer("department_answers", q.id, v)}
                  error={errors[`dept.${q.id}`]}
                />
              ))}
            </div>
          </section>
        )}

        {step === 4 && dept && (
          <section>
            <StepHeading title="Review your application" sub="Check everything looks right before you submit." />
            <div className="space-y-6">
              <ReviewBlock title="Department" onEdit={() => setStep(0)}>
                <ReviewRow label="Primary" value={dept.name} />
                {form.second_department && <ReviewRow label="Second preference" value={getDepartment(form.second_department)?.name ?? ""} />}
              </ReviewBlock>
              <ReviewBlock title="About you" onEdit={() => setStep(1)}>
                <ReviewRow label="Full name" value={form.full_name} />
                <ReviewRow label="Email" value={form.email} />
                <ReviewRow label="Phone / WhatsApp" value={form.phone} />
                <ReviewRow label="Location" value={`${form.city}, ${form.state}`} />
                <ReviewRow label="Current status" value={form.current_status} />
              </ReviewBlock>
              <ReviewBlock title="General questions" onEdit={() => setStep(2)}>
                {commonQuestions.map((q) => (
                  <ReviewRow key={q.id} label={q.label} value={form.common_answers[q.id]} />
                ))}
              </ReviewBlock>
              <ReviewBlock title={`${dept.name} questions`} onEdit={() => setStep(3)}>
                {dept.questions.map((q) => (
                  <ReviewRow key={q.id} label={q.label} value={form.department_answers[q.id]} />
                ))}
              </ReviewBlock>

              <label
                data-error={!!errors.consent}
                className={`flex cursor-pointer gap-3 rounded-2xl p-5 ring-1 ${errors.consent ? "bg-rose-50 ring-rose-300" : "bg-paper ring-black/5"}`}
              >
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => set("consent", e.target.checked)}
                  className="mt-0.5 size-5 shrink-0 accent-brand-700"
                />
                <span className="text-sm leading-relaxed text-ink/80">
                  I have read and accept the{" "}
                  <Link href="/careers#programme" target="_blank" className="font-medium text-brand-700 underline underline-offset-2">
                    programme expectations
                  </Link>{" "}
                  and the{" "}
                  <Link href="/careers/privacy" target="_blank" className="font-medium text-brand-700 underline underline-offset-2">
                    applicant privacy notice
                  </Link>
                  , and I confirm the information I&apos;ve provided is accurate.
                </span>
              </label>
              <ErrorText error={errors.consent} />
            </div>
          </section>
        )}

        {serverMessage && (
          <p role="alert" className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
            {serverMessage}
          </p>
        )}

        <div className="mt-10 flex items-center justify-between gap-4 border-t border-black/5 pt-6">
          <button
            type="button"
            onClick={back}
            disabled={step === 0 || pending}
            className="rounded-full px-5 py-2.5 text-sm font-semibold text-ink/70 ring-1 ring-black/10 transition hover:bg-paper disabled:invisible"
          >
            ← Back
          </button>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:opacity-60"
          >
            {pending ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> Submitting…
              </>
            ) : step === STEPS.length - 1 ? (
              "Submit application"
            ) : (
              "Continue →"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ───────────────────────── small building blocks ───────────────────────── */

function inputCls(error?: string) {
  return `mt-1.5 block w-full rounded-xl border-0 bg-paper px-4 py-3 text-[15px] text-ink ring-1 ring-inset transition placeholder:text-ink/35 focus:bg-white focus:outline-none focus:ring-2 ${
    error ? "ring-rose-400 focus:ring-rose-500" : "ring-black/10 focus:ring-brand-600"
  }`;
}

function StepHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-8">
      <h2 className="font-display text-2xl font-semibold tracking-tight text-brand-900 sm:text-3xl">{title}</h2>
      <p className="mt-1.5 text-ink/60">{sub}</p>
    </div>
  );
}

function Label({ htmlFor, children, optional }: { htmlFor?: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold leading-snug text-ink/85">
      {children}
      {optional && <span className="ml-1.5 font-normal text-ink/45">(optional)</span>}
    </label>
  );
}

function ErrorText({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="mt-1.5 text-sm font-medium text-rose-600" role="alert">
      {error}
    </p>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  className = "",
  ...rest
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  className?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  return (
    <div className={className} data-error={!!error}>
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={inputCls(error)}
        {...rest}
      />
      <ErrorText error={error} />
    </div>
  );
}

function Chip({
  type,
  name,
  label,
  checked,
  onChange,
}: {
  type: "radio" | "checkbox";
  name: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={`cursor-pointer select-none rounded-full px-4 py-2 text-sm font-medium ring-1 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600 ${
        checked ? "bg-brand-700 text-white ring-brand-700" : "bg-paper text-ink/75 ring-black/10 hover:ring-black/25"
      }`}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      {label}
    </label>
  );
}

function QuestionField({
  q,
  idPrefix,
  value,
  onChange,
  error,
}: {
  q: Question;
  idPrefix: string;
  value: AnswerValue | undefined;
  onChange: (v: AnswerValue) => void;
  error?: string;
}) {
  const id = `${idPrefix}-${q.id}`;
  const str = typeof value === "string" ? value : "";
  const list = Array.isArray(value) ? value : [];

  return (
    <div data-error={!!error}>
      {q.type === "radio" || q.type === "checkboxes" ? (
        <fieldset>
          <legend className="text-sm font-semibold leading-snug text-ink/85">
            {q.label}
            {!q.required && <span className="ml-1.5 font-normal text-ink/45">(optional)</span>}
          </legend>
          {q.type === "checkboxes" && <p className="mt-1 text-xs text-ink/45">Select all that apply.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {q.options?.map((o) =>
              q.type === "radio" ? (
                <Chip key={o} type="radio" name={id} label={o} checked={str === o} onChange={() => onChange(o)} />
              ) : (
                <Chip
                  key={o}
                  type="checkbox"
                  name={id}
                  label={o}
                  checked={list.includes(o)}
                  onChange={() => onChange(list.includes(o) ? list.filter((x) => x !== o) : [...list, o])}
                />
              ),
            )}
          </div>
        </fieldset>
      ) : (
        <>
          <Label htmlFor={id} optional={!q.required}>
            {q.label}
          </Label>
          {q.type === "textarea" ? (
            <textarea
              id={id}
              rows={4}
              value={str}
              placeholder={q.placeholder}
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={!!error}
              maxLength={3000}
              className={`${inputCls(error)} resize-y`}
            />
          ) : q.type === "select" ? (
            <select id={id} value={str} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} className={inputCls(error)}>
              <option value="">Select…</option>
              {q.options?.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : (
            <input
              id={id}
              type={q.type === "url" ? "url" : "text"}
              inputMode={q.type === "url" ? "url" : undefined}
              value={str}
              placeholder={q.placeholder ?? (q.type === "url" ? "https://" : undefined)}
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={!!error}
              className={inputCls(error)}
            />
          )}
        </>
      )}
      {q.help && !error && <p className="mt-1.5 text-xs text-ink/50">{q.help}</p>}
      <ErrorText error={error} />
    </div>
  );
}

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl ring-1 ring-black/5">
      <div className="flex items-center justify-between border-b border-black/5 px-5 py-3">
        <h3 className="font-display font-semibold text-brand-900">{title}</h3>
        <button type="button" onClick={onEdit} className="text-sm font-semibold text-brand-700 hover:text-brand-500">
          Edit
        </button>
      </div>
      <dl className="divide-y divide-black/5">{children}</dl>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: AnswerValue | undefined }) {
  const text = Array.isArray(value) ? value.join(", ") : value;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1 px-5 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-6">
      <dt className="text-sm text-ink/55">{label}</dt>
      <dd className="whitespace-pre-line text-sm text-ink/90 [overflow-wrap:anywhere]">{text || <span className="text-ink/35">—</span>}</dd>
    </div>
  );
}
