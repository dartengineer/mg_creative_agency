import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { processSteps, getService } from "@/lib/site";
import { getSettings } from "@/lib/settings";
import { ProjectForm } from "./ProjectForm";

export const metadata: Metadata = { title: "Start a Project" };

export default async function StartProjectPage({ searchParams }: PageProps<"/start-a-project">) {
  const { agency } = await getSettings();
  const { service } = await searchParams;
  const initial = getService(typeof service === "string" ? service : undefined)?.id ?? "";

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-12 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-600">Start a project</p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">Tell us what you&apos;re building.</h1>
          <p className="mt-3 max-w-2xl text-ink/65">
            Takes about 5 minutes. We&apos;ll review your brief and reply within one working day with questions or a proposal.
          </p>
          <div className="mt-10">
            <ProjectForm initialService={initial} />
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl bg-brand-800 p-7 text-white">
            <h2 className="font-display text-lg font-semibold">What happens next</h2>
            <ol className="mt-5 space-y-5">
              {processSteps.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span className="font-display text-sm font-bold text-sun-400">{i + 1}</span>
                  <span>
                    <span className="block text-sm font-semibold">{s.title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-white/65">{s.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-3xl bg-white p-7 ring-1 ring-black/5">
            <h2 className="font-display text-lg font-semibold text-brand-900">Prefer to talk?</h2>
            <p className="mt-2 text-sm text-ink/60">Reach us directly — we&apos;re available {agency.hours}.</p>
            <a href={`mailto:${agency.email}`} className="mt-4 block text-sm font-semibold text-brand-700">{agency.email}</a>
            <a href={`https://wa.me/${agency.whatsapp}`} className="mt-1 block text-sm font-semibold text-brand-700">WhatsApp {agency.phone}</a>
          </div>
        </aside>
      </main>
      <Footer />
    </div>
  );
}
