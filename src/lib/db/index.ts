import "server-only";
import { randomInt } from "crypto";
import { localStore } from "./local";
import { supabaseStore } from "./supabase";
import type { ApplicationStore } from "./types";

export * from "./types";

export const usingSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

if (!usingSupabase && process.env.NODE_ENV === "production") {
  console.warn(
    "[mg] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — falling back to the local file store. " +
      "This is for development only.",
  );
}

export const db: ApplicationStore = usingSupabase ? supabaseStore : localStore;

// No 0/O/1/I to keep references easy to read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** e.g. MGI-27-7KQ4TX */
export function newReference(date = new Date()) {
  let code = "";
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return `MGI-${String(date.getFullYear()).slice(2)}-${code}`;
}
