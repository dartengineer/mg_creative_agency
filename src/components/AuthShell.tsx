import { Logo } from "./Logo";

export function AuthShell({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-screen place-items-center bg-brand-900 px-5 py-12">
      <div className="bg-grid pointer-events-none fixed inset-0 [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_65%)]" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo tone="light" href="/" />
        </div>
        <div className="rounded-3xl bg-white p-8 shadow-2xl shadow-black/30">
          <h1 className="font-display text-2xl font-semibold text-brand-900">{title}</h1>
          {sub && <p className="mt-1 text-sm text-ink/60">{sub}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
