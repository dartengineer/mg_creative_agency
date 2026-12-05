import Link from "next/link";
import type { Project } from "@/lib/site";
import { getService } from "@/lib/site";

export function Eyebrow({ children, tone = "dark" }: { children: React.ReactNode; tone?: "dark" | "light" }) {
  return (
    <p className={`text-sm font-semibold uppercase tracking-[0.18em] ${tone === "light" ? "text-sun-400" : "text-brand-600"}`}>
      {children}
    </p>
  );
}

/** Dark page hero used at the top of inner pages. */
export function PageHero({ eyebrow, title, intro, children }: { eyebrow: string; title: React.ReactNode; intro?: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-brand-800 text-white">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div className="absolute -right-40 -top-40 size-[30rem] rounded-full bg-brand-500/40 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-36 sm:px-8 lg:pb-24 lg:pt-44">
        <Eyebrow tone="light">{eyebrow}</Eyebrow>
        <h1 className="mt-4 max-w-4xl font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

export function ProjectCard({ project, large = false }: { project: Project; large?: boolean }) {
  return (
    <Link href={`/work/${project.slug}`} className="group block">
      <div
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${project.accent} ${large ? "aspect-[4/3]" : "aspect-[4/3]"}`}
      >
        {project.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={project.cover} alt="" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <>
            <div className="absolute -right-10 -top-16 size-64 rounded-full bg-white/20 transition duration-700 group-hover:scale-125" />
            <div className="absolute bottom-8 left-8 size-24 rounded-3xl bg-white/25 transition duration-700 group-hover:rotate-12" />
            <div className="absolute bottom-10 right-10 h-3 w-32 rounded-full bg-white/30" />
          </>
        )}
        <span className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/90 text-brand-900 opacity-0 transition group-hover:opacity-100">
          ↗
        </span>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-brand-900 group-hover:text-brand-600">{project.title}</h3>
          <p className="mt-1 text-sm text-ink/55">{project.services.map((s) => getService(s)?.name).join(" · ")}</p>
        </div>
        <span className="shrink-0 text-sm text-ink/45">{project.year}</span>
      </div>
    </Link>
  );
}

export function CtaBand({ title = "Have a project in mind?", body = "Tell us about it. We'll reply within one working day with next steps." }: { title?: string; body?: string }) {
  return (
    <section className="px-5 py-20 sm:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-brand-700 px-8 py-16 text-center text-white sm:px-16">
        <div className="bg-grid absolute inset-0 opacity-60" />
        <div className="absolute -right-24 -top-24 size-72 rounded-full bg-sun-400/25 blur-3xl" />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl font-display text-4xl font-bold tracking-tight sm:text-5xl">{title}</h2>
          <p className="mx-auto mt-4 max-w-lg text-white/75">{body}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/start-a-project" className="rounded-full bg-white px-7 py-3.5 font-semibold text-brand-800 transition hover:bg-sun-300">
              Start a project →
            </Link>
            <Link href="/contact" className="rounded-full px-7 py-3.5 font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/10">
              Contact us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
