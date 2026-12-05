import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { CtaBand, PageHero, ProjectCard } from "@/components/ui";
import { getService, projects, services } from "@/lib/site";

export const metadata: Metadata = { title: "Our Work" };

export default async function WorkPage({ searchParams }: PageProps<"/work">) {
  const { category } = await searchParams;
  const active = getService(typeof category === "string" ? category : undefined);
  const list = active ? projects.filter((p) => p.services.includes(active.id)) : projects;

  return (
    <div className="flex flex-col">
      <SiteHeader variant="overlay" />
      <PageHero eyebrow="Our work" title="Selected projects." intro="A look at the brands, campaigns, films and products we've helped bring to life." />

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap gap-2" role="navigation" aria-label="Filter by service">
            <FilterLink href="/work" active={!active}>All work</FilterLink>
            {services.map((s) => (
              <FilterLink key={s.id} href={`/work?category=${s.id}`} active={active?.id === s.id}>
                {s.name}
              </FilterLink>
            ))}
          </div>

          {list.length ? (
            <div className="mt-12 grid gap-x-6 gap-y-14 md:grid-cols-2">
              {list.map((p) => (
                <ProjectCard key={p.slug} project={p} large />
              ))}
            </div>
          ) : (
            <p className="mt-16 text-center text-ink/55">No projects in this category yet.</p>
          )}
        </div>
      </section>

      <CtaBand />
      <Footer />
    </div>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      className={`rounded-full px-4 py-2 text-sm font-medium ring-1 transition ${
        active ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-ink/70 ring-black/10 hover:ring-black/25"
      }`}
    >
      {children}
    </Link>
  );
}
