import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { Application, ApplicationNote, ApplicationStore, Lead, LeadNote, LeadStore } from "./types";
import { applyFilters, applyLeadFilters } from "./filter";

/**
 * Development-only store: keeps applications in .data/store.json.
 * Used automatically when Supabase env vars are not set. Do NOT use in
 * production (serverless hosts like Vercel have a read-only filesystem).
 */
const FILE = path.join(process.cwd(), ".data", "store.json");

type Shape = { applications: Application[]; notes: ApplicationNote[]; leads: Lead[]; leadNotes: LeadNote[] } & {
  [table: string]: unknown[];
};

let queue: Promise<unknown> = Promise.resolve();

export async function read(): Promise<Shape> {
  try {
    const data = JSON.parse(await fs.readFile(FILE, "utf8")) as Partial<Shape>;
    return { applications: [], notes: [], leads: [], leadNotes: [], ...data };
  } catch {
    return { applications: [], notes: [], leads: [], leadNotes: [] };
  }
}

/** Serialises read-modify-write cycles so concurrent submissions don't clobber each other. */
export function mutate<T>(fn: (data: Shape) => T): Promise<T> {
  const run = queue.then(async () => {
    const data = await read();
    const result = fn(data);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(data, null, 2));
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export const localStore: ApplicationStore = {
  async create(data, reference) {
    const now = new Date().toISOString();
    const app: Application = {
      ...data,
      id: randomUUID(),
      reference,
      created_at: now,
      updated_at: now,
      status: "new",
      interview_at: null,
    };
    return mutate((d) => {
      if (d.applications.some((a) => a.reference === reference)) throw new Error("duplicate reference");
      d.applications.push(app);
      return app;
    });
  },
  async list(filters) {
    return applyFilters((await read()).applications, filters);
  },
  async get(id) {
    return (await read()).applications.find((a) => a.id === id) ?? null;
  },
  async update(id, patch) {
    await mutate((d) => {
      const app = d.applications.find((a) => a.id === id);
      if (!app) throw new Error("Application not found");
      Object.assign(app, patch, { updated_at: new Date().toISOString() });
    });
  },
  async listNotes(applicationId) {
    return (await read()).notes
      .filter((n) => n.application_id === applicationId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async addNote(applicationId, body, author) {
    await mutate((d) => {
      d.notes.push({ id: randomUUID(), application_id: applicationId, body, author, created_at: new Date().toISOString() });
    });
  },
};

export const localLeadStore: LeadStore = {
  async create(data, reference) {
    const now = new Date().toISOString();
    const lead: Lead = { ...data, id: randomUUID(), reference, created_at: now, updated_at: now, status: "new" };
    return mutate((d) => {
      if (d.leads.some((l) => l.reference === reference)) throw new Error("duplicate reference");
      d.leads.push(lead);
      return lead;
    });
  },
  async list(filters) {
    return applyLeadFilters((await read()).leads, filters);
  },
  async get(id) {
    return (await read()).leads.find((l) => l.id === id) ?? null;
  },
  async update(id, patch) {
    await mutate((d) => {
      const lead = d.leads.find((l) => l.id === id);
      if (!lead) throw new Error("Lead not found");
      Object.assign(lead, patch, { updated_at: new Date().toISOString() });
    });
  },
  async listNotes(leadId) {
    return (await read()).leadNotes
      .filter((n) => n.lead_id === leadId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async addNote(leadId, body, author) {
    await mutate((d) => {
      d.leadNotes.push({ id: randomUUID(), lead_id: leadId, body, author, created_at: new Date().toISOString() });
    });
  },
};
