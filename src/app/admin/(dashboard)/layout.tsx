import type { Metadata } from "next";
import { AdminNav } from "../AdminNav";
import { Logo } from "@/components/Logo";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { ROLE_LABELS, isManager } from "@/lib/users";
import { usingSupabase } from "@/lib/db";
import { configProblems } from "@/lib/env";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireStaff();
  const role = user.role === "super_admin" ? "super" : isManager(user) ? "manager" : "staff";
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-6">
            <Logo href="/admin" />
            <div className="hidden sm:block">
              <AdminNav role={role} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!usingSupabase && (
              <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800 md:inline" title="Applications are saved to .data/store.json">
                Local dev storage
              </span>
            )}
            <Link href="/admin/account" className="hidden text-right leading-tight md:block" title="Your account">
              <span className="block text-sm font-semibold text-ink">{user.name}</span>
              <span className="block text-xs text-ink/45">{ROLE_LABELS[user.role]}</span>
            </Link>
            <form action={signOut}>
              <button className="rounded-full px-4 py-1.5 text-sm font-medium text-ink/70 ring-1 ring-black/10 hover:bg-slate-100">
                Sign out
              </button>
            </form>
          </div>
        </div>
        <div className="border-t border-black/5 px-3 py-2 sm:hidden">
          <AdminNav role={role} />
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
