import "server-only";
import { cache } from "react";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env, isProd } from "./env";
import { STAFF_ROLES, isStaff, toSafe, users, type Role, type SafeUser } from "./users";

/**
 * Account sessions for staff and clients.
 * Cookie = userId.sessionVersion.expiry.signature (HMAC-SHA256 with SESSION_SECRET).
 * Bumping a user's session_version signs them out everywhere.
 */
const COOKIE = "mg_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret() {
  const s = env.sessionSecret;
  if (s && s.length >= 32) return s;
  if (isProd) throw new Error("SESSION_SECRET must be set (32+ characters) in production.");
  return "dev-only-insecure-session-secret-change-me";
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

/** HMAC for other signed tokens (upload tickets, local file links). Domain-separated from session cookies. */
export function signToken(purpose: string, value: string) {
  return sign(`${purpose}:${value}`);
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** The key needed on /setup to create the first Super Administrator. */
export function setupKey() {
  if (env.adminPassword) return env.adminPassword;
  return isProd ? null : "mg-admin";
}

export async function startSession(user: { id: string; session_version: number }) {
  const exp = Date.now() + MAX_AGE * 1000;
  const payload = `${user.id}.${user.session_version}.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in user, or null. Cached for the duration of one request. */
export const getCurrentUser = cache(async (): Promise<SafeUser | null> => {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [id, ver, exp, sig] = parts;
  let valid = false;
  try {
    valid = safeEqual(sig, sign(`${id}.${ver}.${exp}`));
  } catch {
    return null; // misconfigured secret
  }
  if (!valid || Number(exp) < Date.now()) return null;
  const user = await users.get(id);
  if (!user || user.status !== "active" || String(user.session_version) !== ver) return null;
  return toSafe(user);
});

export function homeFor(user: { role: Role }) {
  return isStaff(user) ? "/admin" : "/portal";
}

/** Require a signed-in user, optionally with one of the given roles. Redirects otherwise. */
export async function requireUser(roles?: readonly Role[]): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect(homeFor(user));
  return user;
}

export const requireStaff = () => requireUser(STAFF_ROLES);
/** Super admins and admins (leads, recruitment, clients, all projects). */
export const requireManager = () => requireUser(["super_admin", "admin"]);
export const requireSuperAdmin = () => requireUser(["super_admin"]);

/** For route handlers: returns the user if they have one of the roles, else null (no redirect). */
export async function userWithRole(roles: readonly Role[]) {
  const user = await getCurrentUser();
  return user && roles.includes(user.role) ? user : null;
}

// Simple in-memory login throttle (per server instance).
const attempts = new Map<string, { count: number; first: number }>();
export function loginThrottled(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.first > 15 * 60 * 1000) {
    attempts.set(key, { count: 1, first: now });
    return false;
  }
  entry.count++;
  return entry.count > 10;
}
