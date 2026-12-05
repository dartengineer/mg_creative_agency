import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthShell } from "@/components/AuthShell";
import { SetupForm } from "@/components/AuthForms";
import { setupKey } from "@/lib/auth";
import { anyStaffExists } from "@/lib/users";

export const metadata: Metadata = { title: "First-time setup", robots: { index: false } };

export default async function SetupPage() {
  await connection();
  if (await anyStaffExists()) redirect("/login");
  const devHint = !process.env.ADMIN_PASSWORD && setupKey();

  return (
    <AuthShell title="First-time setup" sub="Create the Super Administrator account. You can invite the rest of the team afterwards.">
      {devHint && (
        <p className="mt-5 rounded-lg bg-sun-300/30 px-3 py-2 text-xs text-ink/70">
          Dev mode: ADMIN_PASSWORD isn&apos;t set, so the setup key is <code className="font-semibold">{devHint}</code>.
        </p>
      )}
      {!setupKey() && (
        <p className="mt-5 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
          Set ADMIN_PASSWORD in your Vercel environment variables and redeploy — it&apos;s the key for this page.
        </p>
      )}
      <SetupForm />
    </AuthShell>
  );
}
