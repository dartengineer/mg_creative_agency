import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthShell } from "@/components/AuthShell";
import { SignInForm } from "@/components/AuthForms";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { configProblems } from "@/lib/env";
import { anyStaffExists } from "@/lib/users";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { agency } = await getSettings();
  await connection();
  const problems = configProblems();
  const user = problems.length ? null : await getCurrentUser();
  if (user) redirect(homeFor(user));
  const { next } = await searchParams;

  let needsSetup = false;
  let dbError = "";
  if (!problems.length) {
    try {
      needsSetup = !(await anyStaffExists());
    } catch (e) {
      dbError = e instanceof Error ? e.message : String(e);
    }
  }

  return (
    <AuthShell title="Sign in" sub="Clients and MG team members sign in here.">
      {problems.length > 0 && (
        <div className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200">
          <p className="font-semibold">Setup needed before anyone can sign in:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {problems.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <p className="mt-2 text-rose-700/80">Add these in Vercel → Project → Settings → Environment Variables, then redeploy.</p>
        </div>
      )}
      {dbError && <p className="mt-5 rounded-xl bg-rose-50 p-4 font-mono text-xs text-rose-800 ring-1 ring-rose-200">{dbError}</p>}
      {needsSetup && (
        <div className="mt-5 rounded-xl bg-sun-300/30 p-4 text-sm text-ink/80">
          No team accounts exist yet.{" "}
          <Link href="/setup" className="font-semibold text-brand-700 underline underline-offset-2">Create the first Super Administrator →</Link>
        </div>
      )}
      <SignInForm next={typeof next === "string" ? next : undefined} />
      <p className="mt-6 text-center text-xs leading-relaxed text-ink/50">
        Forgot your password or lost your invite? Contact us at{" "}
        <a href={`mailto:${agency.email}`} className="font-medium text-brand-700">{agency.email}</a> and we&apos;ll send a new link.
      </p>
    </AuthShell>
  );
}
