import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env, isServerless } from "../env";
import { mutate, read } from "./local";

/**
 * A tiny generic table API used by the portal / accounts / projects features.
 * Works against Supabase in production and the local JSON file in development,
 * so features are written once. Rows always carry a string `id` (UUID).
 */
export type Row = { id: string };

export type FindOptions<T> = { order?: keyof T & string; desc?: boolean; limit?: number };

export interface Table<T extends Row> {
  insert(row: T): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<void>;
  /**
   * Conditional update: only rows matching ALL of `where` change. Returns how many
   * changed — use it to make state transitions (e.g. pending → paid) happen once.
   */
  updateWhere(where: Partial<T>, patch: Partial<T>): Promise<number>;
  get(id: string): Promise<T | null>;
  find(where?: Partial<T>, opts?: FindOptions<T>): Promise<T[]>;
  findIn(column: keyof T & string, values: string[], opts?: FindOptions<T>): Promise<T[]>;
  remove(where: Partial<T>): Promise<void>;
}

const usingSupabase = Boolean(env.supabaseUrl && env.supabaseServiceKey);

function supabaseTable<T extends Row>(name: string): Table<T> {
  const client = () =>
    createClient(env.supabaseUrl.replace(/\/+$/, ""), env.supabaseServiceKey, { auth: { persistSession: false } });
  const fail = (error: { message: string } | null) => {
    if (!error) return;
    let msg = error.message;
    if (/relation .* does not exist|Could not find the table/i.test(msg))
      msg += ` — the "${name}" table is missing. Run supabase/schema.sql (safe to re-run) in the Supabase SQL Editor.`;
    throw new Error(`Database error: ${msg}`);
  };
  return {
    async insert(row) {
      const { data, error } = await client().from(name).insert(row).select().single();
      fail(error);
      return data as T;
    },
    async update(id, patch) {
      const { error } = await client().from(name).update(patch as never).eq("id", id);
      fail(error);
    },
    async updateWhere(where, patch) {
      const { data, error } = await client()
        .from(name)
        .update(patch as never)
        .match(where as Record<string, unknown>)
        .select("id");
      fail(error);
      return data?.length ?? 0;
    },
    async get(id) {
      const { data, error } = await client().from(name).select("*").eq("id", id).maybeSingle();
      fail(error);
      return (data as T) ?? null;
    },
    async find(where = {}, opts = {}) {
      let q = client().from(name).select("*").match(where as Record<string, unknown>);
      if (opts.order) q = q.order(opts.order, { ascending: !opts.desc });
      if (opts.limit) q = q.limit(opts.limit);
      const { data, error } = await q;
      fail(error);
      return (data ?? []) as T[];
    },
    async findIn(column, values, opts = {}) {
      if (!values.length) return [];
      let q = client().from(name).select("*").in(column as string, values as never);
      if (opts.order) q = q.order(opts.order, { ascending: !opts.desc });
      if (opts.limit) q = q.limit(opts.limit);
      const { data, error } = await q;
      fail(error);
      return (data ?? []) as T[];
    },
    async remove(where) {
      const { error } = await client().from(name).delete().match(where as Record<string, unknown>);
      fail(error);
    },
  };
}

function matches<T>(row: T, where: Partial<T>) {
  return Object.entries(where).every(([k, v]) => (row as Record<string, unknown>)[k] === v);
}

function sortRows<T>(rows: T[], opts: FindOptions<T>) {
  let out = rows;
  if (opts.order) {
    const k = opts.order;
    out = [...rows].sort((a, b) => {
      const av = String((a as Record<string, unknown>)[k] ?? "");
      const bv = String((b as Record<string, unknown>)[k] ?? "");
      return opts.desc ? bv.localeCompare(av) : av.localeCompare(bv);
    });
  }
  return opts.limit ? out.slice(0, opts.limit) : out;
}

function localTable<T extends Row>(name: string): Table<T> {
  const rows = async () => ((await read())[name] ?? []) as T[];
  return {
    async insert(row) {
      return mutate((d) => {
        (d[name] ??= []).push(row);
        return row;
      });
    },
    async update(id, patch) {
      await mutate((d) => {
        const row = ((d[name] ?? []) as T[]).find((r) => r.id === id);
        if (!row) throw new Error(`${name} ${id} not found`);
        Object.assign(row, patch);
      });
    },
    async updateWhere(where, patch) {
      return mutate((d) => {
        const hit = ((d[name] ?? []) as T[]).filter((r) => matches(r, where));
        for (const r of hit) Object.assign(r, patch);
        return hit.length;
      });
    },
    async get(id) {
      return (await rows()).find((r) => r.id === id) ?? null;
    },
    async find(where = {}, opts = {}) {
      return sortRows((await rows()).filter((r) => matches(r, where)), opts);
    },
    async findIn(column, values, opts = {}) {
      const set = new Set(values);
      return sortRows((await rows()).filter((r) => set.has(String((r as Record<string, unknown>)[column]))), opts);
    },
    async remove(where) {
      await mutate((d) => {
        d[name] = ((d[name] ?? []) as T[]).filter((r) => !matches(r, where));
      });
    },
  };
}

function missingTable<T extends Row>(): Table<T> {
  const no = (): never => {
    throw new Error("Database not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, then redeploy.");
  };
  return { insert: no, update: no, updateWhere: no, get: no, find: no, findIn: no, remove: no };
}

export function table<T extends Row>(name: string): Table<T> {
  if (usingSupabase) return supabaseTable<T>(name);
  return isServerless ? missingTable<T>() : localTable<T>(name);
}
