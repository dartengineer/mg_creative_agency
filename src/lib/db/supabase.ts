import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "../env";
import type { Application, ApplicationNote, ApplicationStore, Lead, LeadNote, LeadStore } from "./types";

/**
 * Supabase store. Uses the SERVICE ROLE key, so it must only ever run on the
 * server. Row Level Security is enabled on the tables with no public policies
 * (see supabase/schema.sql), which means the anon key cannot read applicant data.
 */
function client() {
  return createClient(env.supabaseUrl.replace(/\/+$/, ""), env.supabaseServiceKey, {
    auth: { persistSession: false },
  });
}

function fail(error: { message: string } | null) {
  if (!error) return;
  let msg = error.message;
  if (/relation .* does not exist|Could not find the table/i.test(msg))
    msg += " — a table is missing. Run supabase/schema.sql (safe to re-run) in the Supabase SQL Editor.";
  else if (/Invalid API key|JWT|JWS/i.test(msg))
    msg += " — check SUPABASE_SERVICE_ROLE_KEY is the service_role (secret) key for this project.";
  else if (/row-level security/i.test(msg))
    msg += " — SUPABASE_SERVICE_ROLE_KEY looks like the anon/public key. Use the service_role (secret) key.";
  else if (/fetch failed|ENOTFOUND|getaddrinfo/i.test(msg))
    msg += " — couldn't reach Supabase. Check SUPABASE_URL is your project URL (https://xxxx.supabase.co).";
  throw new Error(`Database error: ${msg}`);
}

export const supabaseStore: ApplicationStore = {
  async create(data, reference) {
    const { data: row, error } = await client()
      .from("internship_applications")
      .insert({ ...data, reference })
      .select()
      .single();
    fail(error);
    return row as Application;
  },
  async list(f = {}) {
    let query = client()
      .from("internship_applications")
      .select("*")
      .order("created_at", { ascending: f.sort === "oldest" });
    if (f.department) query = query.eq("department", f.department);
    if (f.status) query = query.eq("status", f.status);
    const q = f.q?.trim().replace(/[%,()]/g, "");
    if (q) {
      const like = `%${q}%`;
      query = query.or(
        `full_name.ilike.${like},email.ilike.${like},reference.ilike.${like},phone.ilike.${like},city.ilike.${like}`,
      );
    }
    const { data, error } = await query;
    fail(error);
    return (data ?? []) as Application[];
  },
  async get(id) {
    const { data, error } = await client().from("internship_applications").select("*").eq("id", id).maybeSingle();
    fail(error);
    return (data as Application) ?? null;
  },
  async update(id, patch) {
    const { error } = await client()
      .from("internship_applications")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id);
    fail(error);
  },
  async listNotes(applicationId) {
    const { data, error } = await client()
      .from("internship_application_notes")
      .select("*")
      .eq("application_id", applicationId)
      .order("created_at", { ascending: false });
    fail(error);
    return (data ?? []) as ApplicationNote[];
  },
  async addNote(applicationId, body, author) {
    const { error } = await client()
      .from("internship_application_notes")
      .insert({ application_id: applicationId, body, author });
    fail(error);
  },
};

export const supabaseLeadStore: LeadStore = {
  async create(data, reference) {
    const { data: row, error } = await client().from("leads").insert({ ...data, reference }).select().single();
    fail(error);
    return row as Lead;
  },
  async list(f = {}) {
    let query = client().from("leads").select("*").order("created_at", { ascending: f.sort === "oldest" });
    if (f.type) query = query.eq("type", f.type);
    if (f.status) query = query.eq("status", f.status);
    if (f.service) query = query.contains("services", [f.service]);
    const q = f.q?.trim().replace(/[%,()]/g, "");
    if (q) {
      const like = `%${q}%`;
      query = query.or(
        `name.ilike.${like},email.ilike.${like},reference.ilike.${like},phone.ilike.${like},company.ilike.${like},subject.ilike.${like}`,
      );
    }
    const { data, error } = await query;
    fail(error);
    return (data ?? []) as Lead[];
  },
  async get(id) {
    const { data, error } = await client().from("leads").select("*").eq("id", id).maybeSingle();
    fail(error);
    return (data as Lead) ?? null;
  },
  async update(id, patch) {
    const { error } = await client().from("leads").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
    fail(error);
  },
  async listNotes(leadId) {
    const { data, error } = await client()
      .from("lead_notes")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false });
    fail(error);
    return (data ?? []) as LeadNote[];
  },
  async addNote(leadId, body, author) {
    const { error } = await client().from("lead_notes").insert({ lead_id: leadId, body, author });
    fail(error);
  },
};
