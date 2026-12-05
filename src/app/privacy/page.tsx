import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { agency as brand } from "@/lib/site";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Privacy Notice" };

// CONFIRM: have the agency review this notice before launch.
const sectionsFor = (email: string) => [
  { h: "What we collect", p: "When you contact us or send a project brief, we collect your name, email, phone number, company and the details you share about your project." },
  { h: "Why we collect it", p: "To reply to you, prepare quotations and proposals, and deliver projects you engage us for." },
  { h: "Who can see it", p: "Only authorised MG Creative Agency staff. We never sell your information or share it for marketing." },
  { h: "How long we keep it", p: "Enquiries that don't become projects are deleted after 12 months. Client project records are kept for as long as needed for accounting and legal purposes." },
  { h: "Your choices", p: `You can ask to see, correct or delete your information at any time by emailing ${email}.` },
];

export default async function PrivacyPage() {
  const agency = { ...brand, ...(await getSettings()).agency };
  const sections = sectionsFor(agency.email);
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-14 sm:px-8">
        <h1 className="font-display text-4xl font-bold tracking-tight text-brand-900">Privacy notice</h1>
        <p className="mt-3 text-ink/60">How {agency.name} handles the information you share with us.</p>
        <div className="mt-10 space-y-8">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-display text-xl font-semibold text-brand-900">{s.h}</h2>
              <p className="mt-2 leading-relaxed text-ink/75">{s.p}</p>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
