import "server-only";

/**
 * Server environment, with fallbacks for the names Vercel's Supabase
 * integration and newer Supabase projects use.
 */
export const env = {
  supabaseUrl: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "",
  adminPassword: process.env.ADMIN_PASSWORD || "",
  sessionSecret: process.env.SESSION_SECRET || "",
};

export const isProd = process.env.NODE_ENV === "production";
/** True on Vercel (and other read-only serverless hosts) where the local file store can't work. */
export const isServerless = Boolean(process.env.VERCEL);

/** Human-readable list of missing/invalid settings that stop the admin from working. */
export function configProblems(): string[] {
  const problems: string[] = [];
  if (isProd && !env.adminPassword) problems.push("ADMIN_PASSWORD is not set.");
  if (isProd && env.sessionSecret.length < 32)
    problems.push(
      env.sessionSecret
        ? `SESSION_SECRET is too short (${env.sessionSecret.length} characters — needs at least 32).`
        : "SESSION_SECRET is not set.",
    );
  if (isServerless && !env.supabaseUrl) problems.push("SUPABASE_URL is not set.");
  if (isServerless && !env.supabaseServiceKey) problems.push("SUPABASE_SERVICE_ROLE_KEY is not set.");
  if (env.supabaseUrl && !/^https:\/\/[^/]+\.supabase\.co\/?$/.test(env.supabaseUrl))
    problems.push(
      `SUPABASE_URL should look like https://xxxx.supabase.co (no path at the end). Current value starts with "${env.supabaseUrl.slice(0, 30)}".`,
    );
  const role = keyRole(env.supabaseServiceKey);
  if (role && role !== "service_role")
    problems.push(
      `SUPABASE_SERVICE_ROLE_KEY is the "${role}" key (the public one). Use the service_role / secret key from Supabase → Project Settings → API Keys — otherwise applications can't be saved.`,
    );
  return problems;
}

/** Works out which Supabase key this is: "service_role", "anon", or null if unknown. */
function keyRole(key: string): string | null {
  if (!key) return null;
  if (key.startsWith("sb_secret_")) return "service_role";
  if (key.startsWith("sb_publishable_")) return "anon (publishable)";
  const parts = key.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { role?: string };
    return payload.role ?? null;
  } catch {
    return null;
  }
}
