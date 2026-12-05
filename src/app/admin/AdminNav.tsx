"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/applications", label: "Recruitment" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-1 overflow-x-auto text-sm font-medium">
      {items.map((i) => {
        const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 ${active ? "bg-brand-50 text-brand-700" : "text-ink/60 hover:bg-slate-100 hover:text-ink"}`}
          >
            {i.label}
          </Link>
        );
      })}
      <Link href="/" target="_blank" className="whitespace-nowrap rounded-lg px-3 py-1.5 text-ink/60 hover:bg-slate-100 hover:text-ink">
        View site ↗
      </Link>
    </nav>
  );
}
