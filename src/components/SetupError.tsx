export function SetupError({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div className="rounded-3xl bg-white p-8 ring-1 ring-rose-200">
      <h1 className="font-display text-2xl font-semibold text-rose-700">Couldn&apos;t load applications</h1>
      <p className="mt-3 rounded-xl bg-rose-50 p-4 font-mono text-sm text-rose-800">{message}</p>
      <ul className="mt-5 list-disc space-y-1.5 pl-5 text-sm text-ink/70">
        <li>Run <code className="font-semibold">supabase/schema.sql</code> in Supabase → SQL Editor if you haven&apos;t yet.</li>
        <li>
          In Vercel → Settings → Environment Variables, check <code>SUPABASE_URL</code> and{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> (the service_role / secret key, not the anon key).
        </li>
        <li>Redeploy after changing environment variables — Vercel doesn&apos;t apply them to existing deployments.</li>
      </ul>
    </div>
  );
}
