import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { PageHero } from "@/components/ui";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const { agency } = await getSettings();
  const details = [
    { label: "Email", value: agency.email, href: `mailto:${agency.email}` },
    { label: "Phone / WhatsApp", value: agency.phone, href: `https://wa.me/${agency.whatsapp}` },
    { label: "Studio", value: agency.location },
    { label: "Hours", value: agency.hours },
  ];

  return (
    <div className="flex flex-col">
      <SiteHeader variant="overlay" />
      <PageHero eyebrow="Contact" title="Let's talk." intro="Questions, partnerships or just saying hello — send us a message and we'll reply within one working day." />

      <section className="py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-6">
            <dl className="divide-y divide-black/5 rounded-3xl bg-white px-7 ring-1 ring-black/5">
              {details.map((d) => (
                <div key={d.label} className="py-5">
                  <dt className="text-xs font-medium uppercase tracking-[0.14em] text-ink/45">{d.label}</dt>
                  <dd className="mt-1 font-display text-lg font-semibold text-brand-900">
                    {d.href ? <a href={d.href} className="hover:text-brand-600">{d.value}</a> : d.value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="rounded-3xl bg-brand-800 p-7 text-white">
              <h2 className="font-display text-xl font-semibold">Have a project?</h2>
              <p className="mt-2 text-sm text-white/70">Our project brief form gets you a proposal faster.</p>
              <Link href="/start-a-project" className="mt-5 inline-flex rounded-full bg-sun-400 px-5 py-2.5 text-sm font-semibold text-brand-950 hover:bg-sun-300">
                Start a project →
              </Link>
            </div>
          </div>
          <ContactForm />
        </div>
      </section>
      <Footer />
    </div>
  );
}
