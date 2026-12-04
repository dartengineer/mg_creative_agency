import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = { title: "Applicant Privacy Notice" };

// CONFIRM: have the agency review this notice (retention period, contact email).
const sections = [
  {
    h: "What we collect",
    p: "Your name, email address, phone/WhatsApp number, city and state, current status, your answers to the application questions and any portfolio or work links you choose to share.",
  },
  {
    h: "Why we collect it",
    p: "Only to assess your application for the MG Creative Internship Programme, contact you about its progress and, if you are selected, to begin onboarding.",
  },
  {
    h: "Who can see it",
    p: "Access is restricted to authorised members of the MG Creative Agency recruitment team. We do not sell or share your information with third parties for marketing.",
  },
  {
    h: "How long we keep it",
    p: "We keep applications for up to 12 months after the cohort's recruitment closes, then delete them — unless you join the agency, in which case relevant details move to your team record.",
  },
  {
    h: "Your choices",
    p: "You can ask us to see, correct or delete your application at any time. Contact us and quote your application reference number.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4 sm:px-8">
          <Logo />
          <Link href="/careers" className="text-sm font-medium text-ink/60 hover:text-ink">← Back</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-14 sm:px-8">
        <h1 className="font-display text-4xl font-bold tracking-tight text-brand-900">Applicant privacy notice</h1>
        <p className="mt-3 text-ink/60">How MG Creative Agency handles the information you share when applying for an internship.</p>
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
