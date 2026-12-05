import Link from "next/link";
import { Logo } from "./Logo";
import { agency as brand, nav, services } from "@/lib/site";
import { getSettings } from "@/lib/settings";

export async function Footer() {
  const agency = { ...brand, ...(await getSettings()).agency };
  return (
    <footer className="bg-brand-950 text-white">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo tone="light" href="/" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">{agency.tagline}</p>
          <Link
            href="/start-a-project"
            className="mt-6 inline-flex rounded-full bg-sun-400 px-5 py-2.5 text-sm font-semibold text-brand-950 transition hover:bg-sun-300"
          >
            Start a project →
          </Link>
        </div>
        <FooterCol title="Agency">
          {nav.map((n) => (
            <FooterLink key={n.href} href={n.href}>{n.label}</FooterLink>
          ))}
        </FooterCol>
        <FooterCol title="Services">
          {services.map((s) => (
            <FooterLink key={s.id} href={`/services#${s.id}`}>{s.name}</FooterLink>
          ))}
        </FooterCol>
        <FooterCol title="Get in touch">
          <FooterLink href={`mailto:${agency.email}`}>{agency.email}</FooterLink>
          <FooterLink href={`https://wa.me/${agency.whatsapp}`}>{agency.phone}</FooterLink>
          <li className="text-sm text-white/60">{agency.location}</li>
          <li className="flex gap-4 pt-2">
            {agency.socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="text-sm text-white/60 hover:text-white">
                {s.label}
              </a>
            ))}
          </li>
        </FooterCol>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-6 text-xs text-white/45 sm:flex-row sm:px-8">
          <span>© {new Date().getFullYear()} {agency.name}. All rights reserved.</span>
          <span className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/careers/privacy" className="hover:text-white">Applicant privacy</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/40">{title}</h3>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-sm text-white/70 transition hover:text-white">{children}</Link>
    </li>
  );
}
