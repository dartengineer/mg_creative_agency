import { requireSuperAdmin } from "@/lib/auth";
import { getSettingsRecord } from "@/lib/settings";
import { formatDateTime } from "@/lib/format";
import { SettingsForm } from "@/components/ops/OpsForms";

export default async function SettingsPage() {
  await requireSuperAdmin();
  const { settings, updatedAt, updatedBy } = await getSettingsRecord();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">Settings</h1>
        <p className="mt-1 text-ink/60">
          Agency details, pricing defaults and payment settings.{" "}
          {updatedAt ? <>Last saved {formatDateTime(updatedAt)} by {updatedBy}.</> : <span className="font-medium text-amber-700">Not saved yet — the placeholder values below are in use.</span>}
        </p>
      </div>
      <SettingsForm values={settings} />
      <p className="text-xs text-ink/45">
        Roles and departments are managed under Team. Website text (services, portfolio, internship questions) is edited in the code — see the README.
      </p>
    </div>
  );
}
