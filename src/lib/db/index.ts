import "server-only";
import { randomInt } from "crypto";
import { localLeadStore, localStore } from "./local";
import { supabaseLeadStore, supabaseStore } from "./supabase";
import type { ApplicationStore, LeadStore } from "./types";
import { env, isServerless } from "../env";

export * from "./types";

export const usingSupabase = Boolean(env.supabaseUrl && env.supabaseServiceKey);

if (!usingSupabase && process.env.NODE_ENV === "production") {
  console.warn(
    "[mg] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — falling back to the local file store. " +
      "This is for development only.",
  );
}

const notConfigured = (): never => {
  throw new Error(
    "Database not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your hosting environment variables, then redeploy.",
  );
};
const missingStore: ApplicationStore = {
  create: notConfigured,
  list: notConfigured,
  get: notConfigured,
  update: notConfigured,
  listNotes: notConfigured,
  addNote: notConfigured,
};

const missingLeadStore: LeadStore = {
  create: notConfigured,
  list: notConfigured,
  get: notConfigured,
  update: notConfigured,
  listNotes: notConfigured,
  addNote: notConfigured,
};

export const leadsDb: LeadStore = usingSupabase ? supabaseLeadStore : isServerless ? missingLeadStore : localLeadStore;

// The local file store can't write on Vercel's read-only filesystem.
export const db: ApplicationStore = usingSupabase ? supabaseStore : isServerless ? missingStore : localStore;

// No 0/O/1/I to keep references easy to read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** e.g. MGI-27-7KQ4TX (internship) or MGP-27-… (project brief) / MGC-27-… (contact). */
export function newReference(prefix = "MGI", date = new Date()) {
  let code = "";
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return `${prefix}-${String(date.getFullYear()).slice(2)}-${code}`;
}
