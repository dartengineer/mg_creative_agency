import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-black/5 bg-paper">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-ink/55 sm:flex-row sm:px-8">
        <Logo />
        <div className="flex gap-6">
          <Link href="/careers/privacy" className="hover:text-ink">Privacy notice</Link>
          <span>© {new Date().getFullYear()} MG Creative Agency</span>
        </div>
      </div>
    </footer>
  );
}
