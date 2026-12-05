import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AuthShell } from "@/components/AuthShell";
import { InviteForm } from "@/components/AuthForms";
import { findUserByToken } from "@/lib/users";

export const metadata: Metadata = { title: "Set your password", robots: { index: false } };

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  await connection();
  const { token } = await params;
  const user = await findUserByToken(token);

  if (!user) {
    return (
      <AuthShell title="Link expired" sub="This link is invalid or has expired.">
        <p className="mt-4 text-sm text-ink/70">Please contact MG Creative Agency for a new invite or reset link.</p>
        <Link href="/login" className="mt-6 block rounded-full bg-brand-700 py-3 text-center text-sm font-semibold text-white">Go to sign in</Link>
      </AuthShell>
    );
  }

  const isNew = user.status === "invited";
  return (
    <AuthShell
      title={isNew ? `Welcome, ${user.name.split(" ")[0]}!` : "Reset your password"}
      sub={isNew ? `Set a password to activate your account (${user.email}).` : `Choose a new password for ${user.email}.`}
    >
      <InviteForm token={token} />
    </AuthShell>
  );
}
