import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { configProblems, env, isProd } from "./env";

/**
 * Minimal admin auth for the recruitment dashboard: a single shared password
 * (ADMIN_PASSWORD) and an HMAC-signed, httpOnly session cookie.
 * Replace with Supabase Auth + roles when staff accounts are built (brief §10).
 */
const COOKIE = "mg_admin";
const MAX_AGE = 60 * 60 * 8; // 8 hours

const DEV_PASSWORD = "mg-admin";

function secret() {
  const s = env.sessionSecret;
  if (s && s.length >= 32) return s;
  if (isProd) throw new Error("SESSION_SECRET must be set (32+ characters) in production.");
  return "dev-only-insecure-session-secret-change-me";
}

export function adminPassword() {
  const p = env.adminPassword;
  if (p) return p;
  if (isProd) throw new Error("ADMIN_PASSWORD must be set in production.");
  return DEV_PASSWORD;
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkPassword(input: string) {
  // Compare HMACs so the comparison is constant-time regardless of length.
  return safeEqual(sign(`pw:${input}`), sign(`pw:${adminPassword()}`));
}

export async function createSession() {
  const expires = Date.now() + MAX_AGE * 1000;
  const value = `${expires}.${sign(`session:${expires}`)}`;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (configProblems().length) return false;
  if (!value) return false;
  const [expires, sig] = value.split(".");
  if (!expires || !sig || Number(expires) < Date.now()) return false;
  return safeEqual(sig, sign(`session:${expires}`));
}

/** Call at the top of every admin page, server action and route handler. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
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
  return entry.count > 8;
}
