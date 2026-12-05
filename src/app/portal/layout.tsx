import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { agency as brand } from "@/lib/site";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Client Portal", robots: { index: false } };

export default async function PortalLayout({ children }: LayoutProps<"/portal">) {
  const agency = { ...brand, ...(await getSettings()).agency };
  const me = await requireUser(["client"]);
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-6">
            <Logo href="/portal" />
            <nav className="hidden items-center gap-1 text-sm font-medium sm:flex">
              <Link href="/portal" className="rounded-lg px-3 py-1.5 text-ink/70 hover:bg-slate-100 hover:text-ink">My projects</Link>
              <Link href="/portal/account" className="rounded-lg px-3 py-1.5 text-ink/70 hover:bg-slate-100 hover:text-ink">Account</Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-ink/70 md:inline">{me.name}</span>
            <form action={signOut}>
              <button className="rounded-full px-4 py-1.5 text-sm font-medium text-ink/70 ring-1 ring-black/10 hover:bg-slate-100">Sign out</button>
            </form>
          </div>
        </div>
        <nav className="flex gap-1 border-t border-black/5 px-3 py-2 text-sm font-medium sm:hidden">
          <Link href="/portal" className="rounded-lg px-3 py-1.5 text-ink/70">My projects</Link>
          <Link href="/portal/account" className="rounded-lg px-3 py-1.5 text-ink/70">Account</Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-12">{children}</main>
      <footer className="border-t border-black/5 py-6 text-center text-xs text-ink/45">
        Need help? <a href={`mailto:${agency.email}`} className="font-medium text-brand-700">{agency.email}</a> · <Link href="/" className="hover:text-ink">{agency.name}</Link>
      </footer>
    </div>
  );
}
