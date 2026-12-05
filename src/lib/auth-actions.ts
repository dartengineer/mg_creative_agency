"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, homeFor, loginThrottled, setupKey, startSession } from "./auth";
import { configProblems } from "./env";
import { hashPassword, passwordProblem, verifyPassword } from "./password";
import { anyStaffExists, findUserByEmail, findUserByToken, users } from "./users";
import { randomUUID, createHmac, timingSafeEqual } from "crypto";

export type FormState = { error?: string; ok?: string } | null;

async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

function sameString(a: string, b: string) {
  const k = "compare";
  const ah = createHmac("sha256", k).update(a).digest();
  const bh = createHmac("sha256", k).update(b).digest();
  return timingSafeEqual(ah, bh);
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  if (configProblems().length) return { error: "Sign-in isn't configured yet — see the setup message above." };
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (loginThrottled(`${await clientIp()}:${email}`)) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const user = await findUserByEmail(email);
  const ok = await verifyPassword(password, user?.password_hash);
  if (!user || !ok) return { error: "Incorrect email or password." };
  if (user.status === "disabled") return { error: "This account has been disabled. Please contact the agency." };
  if (user.status !== "active") return { error: "Please finish setting up your account using your invite link." };

  await users.update(user.id, { last_login_at: new Date().toISOString() });
  await startSession(user);
  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : homeFor(user));
}

export async function signOut() {
  await endSession();
  redirect("/login");
}

export async function setupFirstAdmin(_prev: FormState, formData: FormData): Promise<FormState> {
  if (await anyStaffExists()) return { error: "Setup is already complete. Please sign in." };
  const key = setupKey();
  if (!key) return { error: "Set ADMIN_PASSWORD in your environment variables first — it's used as the setup key." };
  if (loginThrottled(`setup:${await clientIp()}`)) return { error: "Too many attempts. Please wait 15 minutes." };
  if (!sameString(String(formData.get("key") ?? ""), key)) return { error: "Incorrect setup key." };

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (name.length < 2) return { error: "Please enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: "Please enter a valid email." };
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  if (await findUserByEmail(email)) return { error: "An account with that email already exists." };

  const user = {
    id: randomUUID(),
    email,
    name,
    role: "super_admin" as const,
    phone: "",
    company: "",
    status: "active" as const,
    password_hash: await hashPassword(password),
    session_version: 1,
    invite_token_hash: null,
    invite_expires_at: null,
    created_at: new Date().toISOString(),
    last_login_at: new Date().toISOString(),
  };
  await users.insert(user);
  await startSession(user);
  redirect("/admin");
}

export async function acceptInvite(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("token") ?? "");
  const user = await findUserByToken(token);
  if (!user) return { error: "This link is invalid or has expired. Ask the agency for a new one." };
  const password = String(formData.get("password") ?? "");
  if (password !== String(formData.get("confirm") ?? "")) return { error: "The two passwords don't match." };
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

  const session_version = user.session_version + 1; // signs out any old sessions
  await users.update(user.id, {
    password_hash: await hashPassword(password),
    status: "active",
    invite_token_hash: null,
    invite_expires_at: null,
    session_version,
    last_login_at: new Date().toISOString(),
  });
  await startSession({ id: user.id, session_version });
  redirect(homeFor(user));
}
