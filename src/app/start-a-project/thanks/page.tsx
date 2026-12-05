import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = { title: "Thank you" };

export default async function ThanksPage({ searchParams }: PageProps<"/start-a-project/thanks">) {
  const { ref } = await searchParams;
  const reference = typeof ref === "string" && /^MG[PC]-\d{2}-[A-Z0-9]{6}$/.test(ref) ? ref : null;
  const isContact = reference?.startsWith("MGC");

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-brand-800 text-white">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-brand-500/40 blur-3xl" />
      <SiteHeader variant="overlay" />
      <main className="relative mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-5 pb-24 pt-32 text-center">
        <div className="grid size-16 place-items-center rounded-full bg-sun-400 text-brand-950 shadow-lg shadow-sun-500/30">
          <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="mt-8 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          {isContact ? "Message received!" : "Brief received!"}
        </h1>
        <p className="mt-4 text-lg text-white/75">
          Thank you. We&apos;ll get back to you within one working day
          {isContact ? "." : " with follow-up questions or a proposal."}
        </p>
        {reference && (
          <div className="mt-10 w-full rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur">
            <p className="text-xs uppercase tracking-[0.2em] text-white/55">Your reference</p>
            <p className="mt-2 select-all font-mono text-3xl font-semibold tracking-wider text-sun-300">{reference}</p>
            <p className="mt-3 text-sm text-white/60">Quote this in any message to us.</p>
          </div>
        )}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/work" className="rounded-full bg-white px-6 py-3 font-semibold text-brand-800 transition hover:bg-sun-300">See our work</Link>
          <Link href="/" className="rounded-full px-6 py-3 font-semibold text-white ring-1 ring-white/25 hover:bg-white/10">Home</Link>
        </div>
      </main>
    </div>
  );
}
