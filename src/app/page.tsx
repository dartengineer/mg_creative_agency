import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { CtaBand, Eyebrow, ProjectCard } from "@/components/ui";
import { processSteps, projects, services } from "@/lib/site";

export default function HomePage() {
  const featured = projects.filter((p) => p.featured).slice(0, 3);

  return (
    <div className="flex flex-col">
      <SiteHeader variant="overlay" />

      {/* ───────────── Hero ───────────── */}
      <section className="relative overflow-hidden bg-brand-800 text-white">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div className="absolute -right-40 -top-40 size-[36rem] rounded-full bg-brand-500/40 blur-3xl" />
        <div className="absolute -bottom-48 -left-32 size-[28rem] rounded-full bg-sun-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-36 sm:px-8 lg:pb-28 lg:pt-48">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Taking on new projects
          </div>
          <h1 className="mt-6 max-w-5xl font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-7xl lg:text-8xl">
            We design brands people{" "}
            <span className="relative whitespace-nowrap text-sun-400">
              remember
              <svg viewBox="0 0 220 12" className="absolute -bottom-2 left-0 w-full text-sun-400/70" aria-hidden>
                <path d="M2 9c40-6 120-9 216-3" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            .
          </h1>
          <div className="mt-10 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-xl text-lg leading-relaxed text-white/75">
              MG Creative Agency is a design studio for brand identity, graphic design, video, motion and digital
              products — from first idea to final files.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/start-a-project"
                className="group inline-flex items-center gap-2 rounded-full bg-sun-400 px-6 py-3.5 text-[15px] font-semibold text-brand-950 shadow-lg shadow-sun-500/20 transition hover:bg-sun-300"
              >
                Start a project <span className="transition group-hover:translate-x-0.5">→</span>
              </Link>
              <Link href="/work" className="rounded-full px-6 py-3.5 text-[15px] font-semibold text-white/85 ring-1 ring-white/20 transition hover:bg-white/10">
                See our work
              </Link>
            </div>
          </div>
        </div>

        {/* Service ticker */}
        <div className="relative overflow-hidden border-t border-white/10 bg-brand-900/60 py-5">
          <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-10 whitespace-nowrap font-display text-xl font-semibold text-white/40 motion-reduce:animate-none">
            {[...services, ...services, ...services, ...services].map((s, i) => (
              <span key={i} className="flex items-center gap-10">
                {s.name}
                <span className="size-2 rounded-full bg-sun-400/70" />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Featured work ───────────── */}
      <section className="py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <Eyebrow>Selected work</Eyebrow>
              <h2 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">
                Ideas, crafted into work that performs.
              </h2>
            </div>
            <Link href="/work" className="text-sm font-semibold text-brand-700 hover:text-brand-500">
              View all work →
            </Link>
          </div>
          <div className="mt-14 grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Services ───────────── */}
      <section className="bg-white py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Eyebrow>What we do</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">
              Five disciplines. One team.
            </h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink/65">
              Bring us one piece of the puzzle or the whole thing. Our departments work together so your brand looks and
              sounds the same everywhere.
            </p>
            <Link href="/services" className="mt-8 inline-flex rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-600">
              Explore services
            </Link>
          </div>
          <ul className="divide-y divide-black/5 border-y border-black/5">
            {services.map((s, i) => (
              <li key={s.id}>
                <Link href={`/services#${s.id}`} className="group flex items-start gap-6 py-7">
                  <span className="font-display text-sm font-bold text-ink/30">0{i + 1}</span>
                  <span className="flex-1">
                    <span className="block font-display text-2xl font-semibold text-brand-900 transition group-hover:text-brand-600 sm:text-3xl">
                      {s.name}
                    </span>
                    <span className="mt-1.5 block text-ink/60">{s.summary}</span>
                  </span>
                  <span className={`mt-1 size-10 shrink-0 rounded-2xl bg-gradient-to-br ${s.accent} transition group-hover:rotate-12`} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────── Process ───────────── */}
      <section className="py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Eyebrow>How we work</Eyebrow>
          <h2 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">
            A clear process, from brief to final files.
          </h2>
          <ol className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((s, i) => (
              <li key={s.title} className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-black/5">
                <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 font-display text-lg font-bold text-brand-700">{i + 1}</span>
                <h3 className="mt-5 font-display text-lg font-semibold text-brand-900">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────── Careers band ───────────── */}
      <section className="px-5 sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 rounded-[2rem] bg-brand-950 p-10 text-white sm:p-14 lg:grid-cols-[1.5fr_1fr] lg:items-center">
          <div>
            <Eyebrow tone="light">Careers</Eyebrow>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">Emerging creative? Learn with us.</h2>
            <p className="mt-4 max-w-xl text-white/65">
              Our internship programme trains new designers, editors and animators on real briefs across all five
              departments.
            </p>
          </div>
          <div className="lg:text-right">
            <Link href="/careers" className="inline-flex rounded-full bg-sun-400 px-6 py-3 font-semibold text-brand-950 transition hover:bg-sun-300">
              View the internship →
            </Link>
          </div>
        </div>
      </section>

      <CtaBand />
      <Footer />
    </div>
  );
}
