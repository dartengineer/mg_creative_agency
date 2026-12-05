"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Level = "super" | "manager" | "staff";

const items: { href: string; label: string; exact?: boolean; min: Level }[] = [
  { href: "/admin", label: "Overview", exact: true, min: "staff" },
  { href: "/admin/leads", label: "Leads", min: "manager" },
  { href: "/admin/clients", label: "Clients", min: "manager" },
  { href: "/admin/projects", label: "Projects", min: "staff" },
  { href: "/admin/tasks", label: "Tasks", min: "staff" },
  { href: "/admin/finance", label: "Finance", min: "manager" },
  { href: "/admin/reports", label: "Reports", min: "manager" },
  { href: "/admin/applications", label: "Recruitment", min: "manager" },
  { href: "/admin/team", label: "Team", min: "super" },
  { href: "/admin/settings", label: "Settings", min: "super" },
];

const rank: Record<Level, number> = { staff: 0, manager: 1, super: 2 };

export function AdminNav({ role }: { role: Level }) {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-1 overflow-x-auto text-sm font-medium">
      {items
        .filter((i) => rank[role] >= rank[i.min])
        .map((i) => {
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
    </nav>
  );
}
