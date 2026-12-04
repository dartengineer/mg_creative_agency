import Link from "next/link";

export function Logo({ tone = "dark", href = "/careers" }: { tone?: "dark" | "light"; href?: string }) {
  const text = tone === "light" ? "text-white" : "text-brand-900";
  return (
    <Link href={href} className={`group inline-flex items-center gap-2.5 ${text}`} aria-label="MG Creative Agency">
      <span className="grid size-9 place-items-center rounded-xl bg-brand-700 font-display text-sm font-extrabold tracking-tight text-white shadow-sm ring-1 ring-white/10 transition group-hover:rotate-[-6deg]">
        MG
      </span>
      <span className="font-display text-[15px] font-semibold leading-none tracking-tight">
        MG Creative
        <span className="block text-[11px] font-medium uppercase tracking-[0.2em] opacity-60">Agency</span>
      </span>
    </Link>
  );
}
