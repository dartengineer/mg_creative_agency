import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { requireAdmin } from "@/lib/auth";
import { usingSupabase } from "@/lib/db";
import { configProblems } from "@/lib/env";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Recruitment admin", robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-6">
            <Logo href="/admin" />
            <nav className="hidden items-center gap-1 text-sm font-medium sm:flex">
              <Link href="/admin" className="rounded-lg bg-brand-50 px-3 py-1.5 text-brand-700">Applications</Link>
              <Link href="/careers" target="_blank" className="rounded-lg px-3 py-1.5 text-ink/60 hover:bg-slate-100 hover:text-ink">
                View careers page ↗
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {!usingSupabase && (
              <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800 md:inline" title="Applications are saved to .data/store.json">
                Local dev storage
              </span>
            )}
            <form action={logout}>
              <button className="rounded-full px-4 py-1.5 text-sm font-medium text-ink/70 ring-1 ring-black/10 hover:bg-slate-100">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <ConfigWarnings />
        {children}
      </main>
    </div>
  );
}

function ConfigWarnings() {
  const problems = configProblems();
  if (!problems.length) return null;
  return (
    <div className="mb-8 rounded-2xl bg-rose-50 p-5 text-sm text-rose-800 ring-1 ring-rose-200">
      <p className="font-semibold">Setup problem — fix this in Vercel → Settings → Environment Variables, then redeploy:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {problems.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </div>
  );
}
