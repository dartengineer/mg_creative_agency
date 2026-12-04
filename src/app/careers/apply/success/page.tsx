import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Application received" };

export default async function SuccessPage({ searchParams }: PageProps<"/careers/apply/success">) {
  const { ref } = await searchParams;
  const reference = typeof ref === "string" && /^MGI-\d{2}-[A-Z0-9]{6}$/.test(ref) ? ref : null;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-brand-800 text-white">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-brand-500/40 blur-3xl" />
      <header className="relative mx-auto w-full max-w-5xl px-5 py-5 sm:px-8">
        <Logo tone="light" />
      </header>
      <main className="relative mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-5 pb-24 text-center">
        <div className="grid size-16 place-items-center rounded-full bg-sun-400 text-brand-950 shadow-lg shadow-sun-500/30">
          <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="mt-8 font-display text-4xl font-bold tracking-tight sm:text-5xl">Application received!</h1>
        <p className="mt-4 text-lg text-white/75">
          Thank you for applying to the MG Creative Internship Programme. Our team will review your application and
          get back to you.
        </p>
        {reference && (
          <div className="mt-10 w-full rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur">
            <p className="text-xs uppercase tracking-[0.2em] text-white/55">Your reference number</p>
            <p className="mt-2 select-all font-mono text-3xl font-semibold tracking-wider text-sun-300">{reference}</p>
            <p className="mt-3 text-sm text-white/60">Save this — please quote it in any message to us.</p>
          </div>
        )}
        <Link href="/careers" className="mt-10 rounded-full bg-white px-6 py-3 font-semibold text-brand-800 transition hover:bg-sun-300">
          Back to the programme
        </Link>
      </main>
    </div>
  );
}
