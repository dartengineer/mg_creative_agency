import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { formatDeadline, getDepartment, isApplicationOpen } from "@/lib/internship";
import { ApplicationForm } from "./ApplicationForm";

export const metadata: Metadata = { title: "Apply — Internship Programme" };

export default async function ApplyPage({ searchParams }: PageProps<"/careers/apply">) {
  const { department } = await searchParams;
  const initialDepartment = getDepartment(typeof department === "string" ? department : undefined)?.id ?? "";
  const open = isApplicationOpen();

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-black/5 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <Logo />
          <Link href="/careers" className="text-sm font-medium text-ink/60 hover:text-ink">
            ← Back to programme
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-600">Internship application</p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-brand-900 sm:text-5xl">
            Tell us about you.
          </h1>
          <p className="mt-3 max-w-2xl text-ink/65">
            Your progress is saved on this device as you go. Applications close on {formatDeadline()}.
          </p>
        </div>

        {open ? (
          <ApplicationForm initialDepartment={initialDepartment} />
        ) : (
          <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
            <h2 className="font-display text-2xl font-semibold text-brand-900">Applications are closed</h2>
            <p className="mt-2 text-ink/65">Thank you for your interest. Please check back for the next cohort.</p>
          </div>
        )}
      </main>
    </div>
  );
}
