import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { CtaBand, Eyebrow, ProjectCard } from "@/components/ui";
import { getProject, getService, projects } from "@/lib/site";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const project = getProject((await params).slug);
  return { title: project ? project.title : "Project" };
}

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  const more = projects.filter((p) => p.slug !== project.slug).slice(0, 2);

  return (
    <div className="flex flex-col">
      <SiteHeader variant="overlay" />
      <section className="relative overflow-hidden bg-brand-800 text-white">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-36 sm:px-8 lg:pt-44">
          <Link href="/work" className="text-sm font-medium text-white/60 hover:text-white">← All work</Link>
          <h1 className="mt-6 max-w-4xl font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">{project.title}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/75">{project.summary}</p>
          <dl className="mt-10 grid max-w-2xl grid-cols-3 gap-6 border-t border-white/15 pt-6 text-sm">
            <div>
              <dt className="text-white/45">Client</dt>
              <dd className="mt-1 font-medium">{project.client}</dd>
            </div>
            <div>
              <dt className="text-white/45">Year</dt>
              <dd className="mt-1 font-medium">{project.year}</dd>
            </div>
            <div>
              <dt className="text-white/45">Services</dt>
              <dd className="mt-1 font-medium">{project.services.map((s) => getService(s)?.name).join(", ")}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className={`relative -mt-px aspect-[16/8] overflow-hidden rounded-b-[2rem] bg-gradient-to-br ${project.accent} sm:rounded-[2rem] sm:mt-12`}>
          {project.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={project.cover} alt={project.title} className="absolute inset-0 size-full object-cover" />
          ) : (
            <>
              <div className="absolute -right-16 -top-24 size-96 rounded-full bg-white/20" />
              <div className="absolute bottom-12 left-12 size-36 rounded-[2rem] bg-white/25" />
            </>
          )}
        </div>
      </div>

      <section className="py-20 sm:py-24">
        <div className="mx-auto grid max-w-5xl gap-14 px-5 sm:px-8">
          {[
            ["The brief", project.brief],
            ["The challenge", project.challenge],
            ["Our approach", project.approach],
            ["The outcome", project.outcome],
          ].map(([t, b]) => (
            <div key={t} className="grid gap-4 md:grid-cols-[220px_1fr]">
              <Eyebrow>{t}</Eyebrow>
              <p className="text-xl leading-relaxed text-ink/80">{b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <h2 className="font-display text-3xl font-bold tracking-tight text-brand-900">More work</h2>
          <div className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-2">
            {more.map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
      <Footer />
    </div>
  );
}
