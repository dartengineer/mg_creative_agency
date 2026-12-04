import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Footer } from "@/components/Footer";
import { departments, formatDeadline, isApplicationOpen, programme } from "@/lib/internship";

// Re-render hourly so the open/closed state follows the deadline.
export const revalidate = 3600;

const steps = [
  { title: "Choose your department", body: "Pick the creative track that excites you most. You can add an optional second preference." },
  { title: "Answer a few questions", body: "Tell us about yourself, then answer questions tailored to your chosen department." },
  { title: "Submit & get a reference", body: "You'll receive a unique reference number straight away. Keep it for any follow-up." },
  { title: "Review & interview", body: "Our team reviews every application. Shortlisted applicants are invited for a short interview." },
];

const faqs = [
  {
    q: "I don't have a portfolio yet. Can I still apply?",
    a: "Yes. Portfolio links are optional. Use your answers to show how you think, what you've tried on your own and what you want to learn — we're looking for potential, not perfection.",
  },
  {
    q: "Can I apply to more than one department?",
    a: "You apply to one primary department and may choose an optional second preference. Your application is reviewed for your first choice first.",
  },
  {
    q: "Is the internship remote?",
    a: `The programme is ${programme.workArrangement.toLowerCase()}. Exact arrangements are confirmed with shortlisted applicants.`,
  },
  {
    q: "What equipment do I need?",
    a: "A laptop or computer that can run the tools for your department, and a reliable internet connection. Let us know in the form if access is a challenge.",
  },
  {
    q: "How will I hear back?",
    a: "We'll contact you by email or WhatsApp using the details you provide. Please quote your reference number in any message to us.",
  },
];

export default function CareersPage() {
  const open = isApplicationOpen();
  const deadline = formatDeadline();

  return (
    <div className="flex flex-col">
      {/* ───────────── Header ───────────── */}
      <header className="absolute inset-x-0 top-0 z-30">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Logo tone="light" />
          <div className="hidden items-center gap-8 text-sm font-medium text-white/75 md:flex">
            <a href="#programme" className="transition hover:text-white">Programme</a>
            <a href="#departments" className="transition hover:text-white">Departments</a>
            <a href="#how" className="transition hover:text-white">How to apply</a>
            <a href="#faq" className="transition hover:text-white">FAQ</a>
          </div>
          <Link
            href="/careers/apply"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-800 shadow-sm transition hover:bg-sun-300"
          >
            Apply now
          </Link>
        </nav>
      </header>

      {/* ───────────── Hero ───────────── */}
      <section className="relative overflow-hidden bg-brand-800 text-white">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div className="absolute -right-40 -top-40 size-[34rem] rounded-full bg-brand-500/40 blur-3xl" />
        <div className="absolute -bottom-48 -left-32 size-[28rem] rounded-full bg-sun-400/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 pb-24 pt-36 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:pb-32 lg:pt-44">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
              <span className={`size-1.5 rounded-full ${open ? "bg-emerald-400" : "bg-rose-400"}`} />
              {open ? `Applications open · ${programme.cohort}` : "Applications closed"}
            </div>
            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              Start your creative career where{" "}
              <span className="relative whitespace-nowrap text-sun-400">
                real work
                <svg viewBox="0 0 220 12" className="absolute -bottom-2 left-0 w-full text-sun-400/70" aria-hidden>
                  <path d="M2 9c40-6 120-9 216-3" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
                </svg>
              </span>{" "}
              happens.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
              The {programme.name} is a hands-on programme for emerging designers, editors and animators. Learn
              from working creatives, contribute to live briefs and leave with work you&apos;re proud of.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              {open ? (
                <Link
                  href="/careers/apply"
                  className="group inline-flex items-center gap-2 rounded-full bg-sun-400 px-6 py-3.5 text-[15px] font-semibold text-brand-950 shadow-lg shadow-sun-500/20 transition hover:bg-sun-300"
                >
                  Start your application
                  <span className="transition group-hover:translate-x-0.5">→</span>
                </Link>
              ) : (
                <span className="rounded-full bg-white/10 px-6 py-3.5 text-[15px] font-semibold text-white/70">
                  Applications are closed
                </span>
              )}
              <a
                href="#programme"
                className="rounded-full px-5 py-3.5 text-[15px] font-semibold text-white/85 ring-1 ring-white/20 transition hover:bg-white/10"
              >
                Learn more
              </a>
            </div>
            <p className="mt-6 text-sm text-white/55">
              Deadline: <span className="font-medium text-white/85">{deadline}</span> · Takes about 15 minutes
            </p>
          </div>

          {/* Department collage */}
          <div className="relative mx-auto hidden h-[520px] w-full max-w-md sm:block" aria-hidden>
            {departments.map((d, i) => {
              const pos = [
                "left-0 top-0 [--r:-6deg]",
                "right-0 top-10 [--r:5deg]",
                "left-14 top-[175px] [--r:3deg]",
                "right-0 top-[235px] [--r:-4deg]",
                "left-0 bottom-0 [--r:-2deg]",
              ][i];
              return (
                <div
                  key={d.id}
                  className={`animate-float absolute ${pos} w-52 rounded-2xl bg-white/95 p-3 text-ink shadow-2xl shadow-brand-950/40`}
                  style={{ animationDelay: `${i * -1.3}s` }}
                >
                  <div className={`h-20 rounded-xl bg-gradient-to-br ${d.accent} relative overflow-hidden`}>
                    <div className="absolute -right-4 -top-6 size-20 rounded-full bg-white/25" />
                    <div className="absolute bottom-2 left-3 size-6 rounded-md bg-white/40" />
                  </div>
                  <p className="mt-2.5 font-display text-sm font-semibold">{d.name}</p>
                  <p className="text-[11px] text-ink/50">{d.tools.slice(0, 3).join(" · ")}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick facts strip */}
        <div className="relative border-t border-white/10 bg-brand-900/60 backdrop-blur">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-5 sm:px-8 lg:grid-cols-4">
            {[
              ["Duration", programme.duration],
              ["Arrangement", programme.workArrangement.split(" — ")[0]],
              ["Commitment", programme.commitment],
              ["Departments", `${departments.length} creative tracks`],
            ].map(([k, v]) => (
              <div key={k} className="py-6 pr-4">
                <dt className="text-xs uppercase tracking-[0.18em] text-white/45">{k}</dt>
                <dd className="mt-1.5 font-display text-lg font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ───────────── Programme ───────────── */}
      <section id="programme" className="scroll-mt-10 py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-16 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-600">The programme</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">
              Learn by doing, alongside people who do it every day.
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-ink/70">
              Over {programme.duration}, you&apos;ll join one of our creative departments, work through structured
              assignments and contribute to real agency projects — with regular feedback from your department lead.
            </p>

            <ul className="mt-10 grid gap-4 sm:grid-cols-2">
              {programme.benefits.map((b) => (
                <li key={b} className="flex gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                    <Check />
                  </span>
                  <span className="text-[15px] leading-snug text-ink/80">{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-6">
            <div className="rounded-3xl bg-brand-700 p-8 text-white sm:p-10">
              <h3 className="font-display text-2xl font-semibold">What we expect from you</h3>
              <ol className="mt-6 space-y-4">
                {programme.expectations.map((e, i) => (
                  <li key={e} className="flex gap-4">
                    <span className="font-display text-sm font-bold text-sun-400">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-[15px] leading-relaxed text-white/85">{e}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Fact label="Application deadline" value={deadline} />
              <Fact label="Compensation" value={programme.compensation} />
              <Fact label="Work arrangement" value={programme.workArrangement} />
              <Fact label="Who can apply" value="Students, graduates & self-taught creatives" />
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── Departments ───────────── */}
      <section id="departments" className="scroll-mt-10 bg-white py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-600">Departments</p>
              <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">
                Five tracks. One creative team.
              </h2>
            </div>
            <p className="max-w-md text-ink/65">
              Each department has its own tailored questions, so we can understand your skills and where you want to
              grow.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d, i) => (
              <article
                key={d.id}
                className={`group relative flex flex-col overflow-hidden rounded-3xl bg-paper p-7 ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/10 ${
                  i === 0 ? "lg:row-span-1" : ""
                }`}
              >
                <div className={`mb-6 h-28 rounded-2xl bg-gradient-to-br ${d.accent} relative overflow-hidden`}>
                  <div className="absolute -right-6 -top-10 size-32 rounded-full bg-white/20 transition duration-500 group-hover:scale-125" />
                  <span className="absolute bottom-3 left-4 font-display text-4xl font-extrabold text-white/90">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="font-display text-xl font-semibold text-brand-900">{d.name}</h3>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink/65">{d.description}</p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {d.tools.map((t) => (
                    <span key={t} className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-ink/60 ring-1 ring-black/5">
                      {t}
                    </span>
                  ))}
                </div>
                <Link
                  href={`/careers/apply?department=${d.id}`}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-500"
                >
                  Apply for {d.short} <span className="transition group-hover:translate-x-1">→</span>
                </Link>
              </article>
            ))}

            <div className="flex flex-col justify-between rounded-3xl bg-brand-900 p-7 text-white">
              <div>
                <h3 className="font-display text-xl font-semibold">Beginners are welcome.</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-white/70">
                  No formal portfolio? Tell us what you&apos;ve explored, what you&apos;re curious about and how you
                  learn. Potential counts.
                </p>
              </div>
              <Link
                href="/careers/apply"
                className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-sun-400 px-5 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-sun-300"
              >
                Start applying →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── How it works ───────────── */}
      <section id="how" className="scroll-mt-10 py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-600">How to apply</p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">
            Four simple steps.
          </h2>
          <ol className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="relative rounded-3xl bg-white p-7 shadow-sm ring-1 ring-black/5">
                <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 font-display text-lg font-bold text-brand-700">
                  {i + 1}
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold text-brand-900">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────── FAQ ───────────── */}
      <section id="faq" className="scroll-mt-10 bg-white py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-600">FAQ</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-brand-900">Questions, answered.</h2>
            <p className="mt-4 text-ink/65">
              Read our{" "}
              <Link href="/careers/privacy" className="font-medium text-brand-700 underline underline-offset-4">
                applicant privacy notice
              </Link>{" "}
              to see how we handle your information.
            </p>
          </div>
          <div className="divide-y divide-black/5 rounded-3xl bg-paper px-6 ring-1 ring-black/5 sm:px-8">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-[17px] font-semibold text-brand-900">
                  {f.q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-brand-700 ring-1 ring-black/5 transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 pr-10 text-[15px] leading-relaxed text-ink/70">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── CTA ───────────── */}
      <section className="px-5 py-20 sm:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-brand-700 px-8 py-16 text-center text-white sm:px-16">
          <div className="bg-grid absolute inset-0 opacity-60" />
          <div className="absolute -right-24 -top-24 size-72 rounded-full bg-sun-400/25 blur-3xl" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Ready to create with us?
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-white/75">
              Applications close on {deadline}. It takes about 15 minutes — and you can pick up where you left off.
            </p>
            <Link
              href="/careers/apply"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-semibold text-brand-800 transition hover:bg-sun-300"
            >
              Apply now →
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink/45">{label}</p>
      <p className="mt-1.5 font-display text-[17px] font-semibold leading-snug text-brand-900">{value}</p>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
