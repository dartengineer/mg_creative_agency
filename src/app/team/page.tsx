import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { CtaBand, Eyebrow, PageHero } from "@/components/ui";
import { services } from "@/lib/site";

export const metadata: Metadata = { title: "Our Team" };

// CONFIRM: once the agency approves, add team members (name, role, photo) here.
const leadership: { name: string; role: string; photo?: string }[] = [];

export default function TeamPage() {
  return (
    <div className="flex flex-col">
      <SiteHeader variant="overlay" />
      <PageHero
        eyebrow="Our team"
        title="Specialists who work as one."
        intro="Each project is handled by the department that fits it best — with leads who review every piece of work before it reaches you."
      />

      {leadership.length > 0 && (
        <section className="py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <Eyebrow>Leadership</Eyebrow>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {leadership.map((p) => (
                <div key={p.name}>
                  <div className="aspect-[4/5] overflow-hidden rounded-3xl bg-brand-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.photo && <img src={p.photo} alt={p.name} className="size-full object-cover" />}
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-brand-900">{p.name}</h3>
                  <p className="text-sm text-ink/55">{p.role}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Eyebrow>Departments</Eyebrow>
          <h2 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">How our studio is organised.</h2>
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <div key={s.id} className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-black/5">
                <div className={`h-24 rounded-2xl bg-gradient-to-br ${s.accent}`} />
                <h3 className="mt-6 font-display text-xl font-semibold text-brand-900">{s.name}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{s.description}</p>
              </div>
            ))}
            <div className="flex flex-col justify-between rounded-3xl bg-brand-900 p-7 text-white">
              <div>
                <h3 className="font-display text-xl font-semibold">Want to join us?</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-white/70">
                  We regularly welcome interns into every department. See the current programme.
                </p>
              </div>
              <Link href="/careers" className="mt-8 inline-flex w-fit rounded-full bg-sun-400 px-5 py-2.5 text-sm font-semibold text-brand-950 hover:bg-sun-300">
                Careers →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
      <Footer />
    </div>
  );
}
