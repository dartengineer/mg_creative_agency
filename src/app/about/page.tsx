import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { CtaBand, Eyebrow, PageHero } from "@/components/ui";
import { values } from "@/lib/site";

export const metadata: Metadata = { title: "About" };

// CONFIRM: replace the story, vision and mission with the agency's own words.
export default function AboutPage() {
  return (
    <div className="flex flex-col">
      <SiteHeader variant="overlay" />
      <PageHero
        eyebrow="About us"
        title="A creative studio built on craft, clarity and care."
        intro="MG Creative Agency helps businesses look, sound and move like the brands they want to be — and trains the next generation of creatives along the way."
      />

      <section className="py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <Eyebrow>Our story</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-brand-900">Started with a simple idea.</h2>
          </div>
          <div className="space-y-5 text-lg leading-relaxed text-ink/70">
            <p>
              Great businesses deserve great creative work — not just a logo, but a brand that shows up consistently in
              every post, video, pitch deck and product screen.
            </p>
            <p>
              MG Creative Agency brings brand identity, graphic design, video editing, motion graphics and product
              design under one roof, so our clients work with one team that understands the whole picture.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 sm:px-8 md:grid-cols-2">
          <div className="rounded-3xl bg-brand-700 p-10 text-white">
            <Eyebrow tone="light">Vision</Eyebrow>
            <p className="mt-4 font-display text-2xl font-semibold leading-snug sm:text-3xl">
              To be the creative partner growing African brands trust to tell their story to the world.
            </p>
          </div>
          <div className="rounded-3xl bg-paper p-10 ring-1 ring-black/5">
            <Eyebrow>Mission</Eyebrow>
            <p className="mt-4 font-display text-2xl font-semibold leading-snug text-brand-900 sm:text-3xl">
              To deliver thoughtful, high-quality creative work on clear terms — and to develop emerging talent along the way.
            </p>
          </div>
        </div>
      </section>

      <section className="py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Eyebrow>Our values</Eyebrow>
          <h2 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">What guides our work.</h2>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <div key={v.title} className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-black/5">
                <span className="font-display text-sm font-bold text-sun-500">0{i + 1}</span>
                <h3 className="mt-4 font-display text-xl font-semibold text-brand-900">{v.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-24 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <Eyebrow>Our approach</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-brand-900">Understand first. Then create.</h2>
          </div>
          <ul className="space-y-6">
            {[
              ["We listen", "Every project starts with a structured brief so we understand your goals, audience and constraints."],
              ["We agree terms clearly", "A written proposal sets out scope, deliverables, timeline, revisions and payment before work begins."],
              ["We show, then refine", "You review watermarked previews and give feedback, with revision rounds built into every project."],
              ["We deliver securely", "Final, full-quality files are released through your client portal once the project is complete."],
            ].map(([t, b]) => (
              <li key={t} className="border-l-2 border-sun-400 pl-6">
                <h3 className="font-display text-lg font-semibold text-brand-900">{t}</h3>
                <p className="mt-1 leading-relaxed text-ink/65">{b}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand />
      <Footer />
    </div>
  );
}
