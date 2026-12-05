import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Logo } from "@/components/Logo";
import { isAdmin } from "@/lib/auth";
import { configProblems } from "@/lib/env";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function LoginPage() {
  // Render per request so environment variables are read at runtime, not build time.
  await connection();
  if (await isAdmin()) redirect("/admin");
  const devHint = process.env.NODE_ENV !== "production" && !process.env.ADMIN_PASSWORD;
  const problems = configProblems();

  return (
    <div className="grid min-h-screen place-items-center bg-brand-900 px-5">
      <div className="bg-grid pointer-events-none fixed inset-0 [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_65%)]" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo tone="light" href="/careers" />
        </div>
        <div className="rounded-3xl bg-white p-8 shadow-2xl shadow-black/30">
          <h1 className="font-display text-2xl font-semibold text-brand-900">Recruitment admin</h1>
          <p className="mt-1 text-sm text-ink/60">Sign in to review internship applications.</p>
          {problems.length > 0 && (
            <div className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200">
              <p className="font-semibold">Setup needed before you can sign in:</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <p className="mt-2 text-rose-700/80">
                Add these in Vercel → Project → Settings → Environment Variables, then redeploy.
              </p>
            </div>
          )}
          <LoginForm />
          {devHint && (
            <p className="mt-5 rounded-lg bg-sun-300/30 px-3 py-2 text-xs text-ink/70">
              Dev mode: ADMIN_PASSWORD isn&apos;t set, so the password is <code className="font-semibold">mg-admin</code>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
