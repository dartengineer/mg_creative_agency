"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
import { nav } from "@/lib/site";

/**
 * `overlay` sits transparently on top of a dark hero; `solid` is a white bar.
 */
export function SiteHeader({ variant = "solid" }: { variant?: "overlay" | "solid" }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const overlay = variant === "overlay";

  return (
    <header className={overlay ? "absolute inset-x-0 top-0 z-30" : "sticky top-0 z-30 border-b border-black/5 bg-white/85 backdrop-blur"}>
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 sm:px-8 lg:py-5">
        <Logo tone={overlay ? "light" : "dark"} href="/" />
        <div className={`hidden items-center gap-7 text-sm font-medium lg:flex ${overlay ? "text-white/75" : "text-ink/65"}`}>
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`transition ${
                  active ? (overlay ? "text-white" : "text-brand-700") : overlay ? "hover:text-white" : "hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className={`hidden rounded-full px-4 py-2 text-sm font-semibold transition md:inline-flex ${overlay ? "text-white/85 hover:text-white" : "text-ink/70 hover:text-ink"}`}
          >
            Client login
          </Link>
          <Link
            href="/start-a-project"
            className={`hidden rounded-full px-4 py-2 text-sm font-semibold shadow-sm transition sm:inline-flex ${
              overlay ? "bg-white text-brand-800 hover:bg-sun-300" : "bg-brand-700 text-white hover:bg-brand-600"
            }`}
          >
            Start a project
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label="Menu"
            className={`grid size-10 place-items-center rounded-full lg:hidden ${overlay ? "text-white ring-1 ring-white/25" : "text-ink ring-1 ring-black/10"}`}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />}
            </svg>
          </button>
        </div>
      </nav>

      {open && (
        <div className="mx-3 mb-3 rounded-2xl bg-white p-3 shadow-xl ring-1 ring-black/5 lg:hidden">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-4 py-3 font-medium text-ink/80 hover:bg-paper"
            >
              {item.label}
            </Link>
          ))}
          <Link href="/login" onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 font-medium text-ink/80 hover:bg-paper">
            Client login
          </Link>
          <Link
            href="/start-a-project"
            onClick={() => setOpen(false)}
            className="mt-2 block rounded-xl bg-brand-700 px-4 py-3 text-center font-semibold text-white"
          >
            Start a project
          </Link>
        </div>
      )}
    </header>
  );
}
