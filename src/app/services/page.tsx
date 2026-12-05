import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { CtaBand, PageHero, ProjectCard } from "@/components/ui";
import { projects, services } from "@/lib/site";

export const metadata: Metadata = { title: "Services" };

export default function ServicesPage() {
  return (
    <div className="flex flex-col">
      <SiteHeader variant="overlay" />
      <PageHero
        eyebrow="Services"
        title="Everything your brand needs to show up well."
        intro="Pick a single service or combine them. Every project starts with a clear brief and a written proposal."
      >
        <div className="mt-10 flex flex-wrap gap-2">
          {services.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white/85 ring-1 ring-white/15 hover:bg-white/20">
              {s.name}
            </a>
          ))}
        </div>
      </PageHero>

      <div className="divide-y divide-black/5">
        {services.map((s, i) => {
          const related = projects.filter((p) => p.services.includes(s.id)).slice(0, 2);
          return (
            <section key={s.id} id={s.id} className={`scroll-mt-20 py-20 sm:py-24 ${i % 2 ? "bg-white" : ""}`}>
              <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2">
                <div>
                  <div className={`size-14 rounded-2xl bg-gradient-to-br ${s.accent}`} />
                  <h2 className="mt-6 font-display text-4xl font-bold tracking-tight text-brand-900">{s.name}</h2>
                  <p className="mt-2 font-display text-xl text-ink/55">{s.summary}</p>
                  <p className="mt-6 text-lg leading-relaxed text-ink/70">{s.description}</p>
                  <Link
                    href={`/start-a-project?service=${s.id}`}
                    className="mt-8 inline-flex rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-600"
                  >
                    Enquire about {s.name} →
                  </Link>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/45">Deliverables</h3>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {s.deliverables.map((d) => (
                      <li key={d} className="flex items-center gap-3 rounded-2xl bg-paper px-4 py-3.5 text-[15px] text-ink/80 ring-1 ring-black/5">
                        <span className="size-2 shrink-0 rounded-full bg-sun-400" />
                        {d}
                      </li>
                    ))}
                  </ul>
                  {related.length > 0 && (
                    <div className="mt-10 grid gap-6 sm:grid-cols-2">
                      {related.map((p) => (
                        <ProjectCard key={p.slug} project={p} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <CtaBand title="Not sure what you need?" body="Describe the problem — we'll recommend the right mix of services in our proposal." />
      <Footer />
    </div>
  );
}
