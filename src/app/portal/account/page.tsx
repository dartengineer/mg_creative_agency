import { requireUser } from "@/lib/auth";
import { PasswordForm, ProfileForm } from "@/components/AccountForms";

export default async function PortalAccount() {
  const me = await requireUser(["client"]);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Your account</h1>
        <p className="mt-1 text-ink/60">{me.email}</p>
      </div>
      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5 sm:p-8">
        <h2 className="mb-4 font-display text-lg font-semibold text-brand-900">Profile</h2>
        <ProfileForm user={me} />
      </section>
      <section className="rounded-3xl bg-white p-6 ring-1 ring-black/5 sm:p-8">
        <h2 className="mb-4 font-display text-lg font-semibold text-brand-900">Change password</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
