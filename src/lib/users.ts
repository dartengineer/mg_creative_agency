import "server-only";
import { randomUUID } from "crypto";
import { table } from "./db/table";
import { hashToken, newToken } from "./password";

export const STAFF_ROLES = ["super_admin", "admin", "lead", "staff"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export type Role = StaffRole | "client";

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Administrator",
  admin: "Management / Admin",
  lead: "Department Lead",
  staff: "Staff / Intern",
  client: "Client",
};

export type UserStatus = "invited" | "active" | "disabled";

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  phone: string;
  company: string;
  /** Agency department (team members only) — see DEPARTMENT_IDS in internship.ts. */
  department?: string | null;
  status: UserStatus;
  password_hash: string | null;
  session_version: number;
  invite_token_hash: string | null;
  invite_expires_at: string | null;
  created_at: string;
  last_login_at: string | null;
};

/** User without secrets — safe to pass to components. */
export type SafeUser = Omit<User, "password_hash" | "invite_token_hash">;

export const users = table<User>("users");

export function toSafe(u: User): SafeUser {
  const { password_hash: _p, invite_token_hash: _t, ...rest } = u; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest;
}

export const isStaff = (u: { role: Role }) => (STAFF_ROLES as readonly string[]).includes(u.role);
export const isManager = (u: { role: Role }) => u.role === "super_admin" || u.role === "admin";
export const isLead = (u: { role: Role }) => u.role === "lead";

export async function findUserByEmail(email: string) {
  const [u] = await users.find({ email: email.trim().toLowerCase() });
  return u ?? null;
}

export async function anyStaffExists() {
  const all = await users.find();
  return all.some(isStaff);
}

const INVITE_DAYS = 7;

/** Creates an account in "invited" state and returns the one-time invite token. */
export async function createInvitedUser(input: { email: string; name: string; role: Role; phone?: string; company?: string; department?: string | null }) {
  const { token, hash } = newToken();
  const user: User = {
    id: randomUUID(),
    email: input.email.trim().toLowerCase(),
    name: input.name.trim(),
    role: input.role,
    phone: input.phone?.trim() ?? "",
    company: input.company?.trim() ?? "",
    ...(input.department ? { department: input.department } : {}),
    status: "invited",
    password_hash: null,
    session_version: 1,
    invite_token_hash: hash,
    invite_expires_at: new Date(Date.now() + INVITE_DAYS * 864e5).toISOString(),
    created_at: new Date().toISOString(),
    last_login_at: null,
  };
  await users.insert(user);
  return { user, token };
}

/** New one-time link for an existing user (invite resend or password reset). */
export async function issueAccessLink(userId: string) {
  const { token, hash } = newToken();
  await users.update(userId, {
    invite_token_hash: hash,
    invite_expires_at: new Date(Date.now() + INVITE_DAYS * 864e5).toISOString(),
  });
  return token;
}

export async function findUserByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const [u] = await users.find({ invite_token_hash: hashToken(token) });
  if (!u || !u.invite_expires_at || new Date(u.invite_expires_at).getTime() < Date.now() || u.status === "disabled") return null;
  return u;
}
