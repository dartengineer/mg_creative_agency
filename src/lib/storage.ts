import "server-only";
import { promises as fs, createWriteStream } from "fs";
import path from "path";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
import { createClient } from "@supabase/supabase-js";
import { env, isServerless } from "./env";
import { signToken } from "./auth";

/**
 * Private file storage for project files.
 * - Production: a PRIVATE Supabase Storage bucket. Browsers upload straight to it with
 *   one-time signed upload URLs (so big videos never pass through Vercel's 4.5 MB limit)
 *   and download through short-lived signed URLs that the server hands out after a
 *   permission check. Nothing is ever public or guessable.
 * - Development: .data/files on disk, served through signed, expiring links.
 */
export const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "project-files";
export const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB) || 50;

const usingSupabase = Boolean(env.supabaseUrl && env.supabaseServiceKey);
const LOCAL_ROOT = path.join(process.cwd(), ".data", "files");
const SAFE_PATH = /^projects\/[0-9a-f-]{36}\/[a-z]+\/[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)?$/;

export function isSafePath(p: string) {
  return SAFE_PATH.test(p) && !p.includes("..");
}

export type UploadTarget = { url: string; headers: Record<string, string> };

interface Store {
  uploadTarget(p: string, contentType: string): Promise<UploadTarget>;
  stat(p: string): Promise<{ size: number } | null>;
  read(p: string): Promise<Buffer>;
  write(p: string, data: Buffer, contentType: string): Promise<void>;
  signedUrl(p: string, seconds: number, downloadName?: string): Promise<string>;
  remove(paths: string[]): Promise<void>;
}

function fail(error: { message: string } | null, what: string) {
  if (!error) return;
  const hint = /bucket not found/i.test(error.message)
    ? ` — create a PRIVATE bucket named "${BUCKET}" (run supabase/migrations/005_delivery.sql).`
    : "";
  throw new Error(`Storage error (${what}): ${error.message}${hint}`);
}

function supabaseStore(): Store {
  const bucket = () =>
    createClient(env.supabaseUrl.replace(/\/+$/, ""), env.supabaseServiceKey, { auth: { persistSession: false } }).storage.from(BUCKET);
  return {
    async uploadTarget(p, contentType) {
      const { data, error } = await bucket().createSignedUploadUrl(p);
      fail(error, "prepare upload");
      return { url: data!.signedUrl, headers: { "content-type": contentType || "application/octet-stream", "x-upsert": "false" } };
    },
    async stat(p) {
      const { data, error } = await bucket().info(p);
      if (error) return null;
      return { size: Number((data as { size?: number }).size ?? 0) };
    },
    async read(p) {
      const { data, error } = await bucket().download(p);
      fail(error, "read");
      return Buffer.from(await data!.arrayBuffer());
    },
    async write(p, data, contentType) {
      const { error } = await bucket().upload(p, data, { contentType, upsert: true });
      fail(error, "write");
    },
    async signedUrl(p, seconds, downloadName) {
      const { data, error } = await bucket().createSignedUrl(p, seconds, downloadName ? { download: downloadName } : undefined);
      fail(error, "sign");
      return data!.signedUrl;
    },
    async remove(paths) {
      if (paths.length) await bucket().remove(paths);
    },
  };
}

/** Signed link to the local dev file route: /api/files/local?op=…&path=…&exp=…&sig=… */
function localLink(op: "get" | "put", p: string, seconds: number, name?: string) {
  const exp = Math.floor(Date.now() / 1000) + seconds;
  const q = new URLSearchParams({ op, path: p, exp: String(exp), ...(name ? { name } : {}) });
  q.set("sig", signToken("localfile", `${op}|${p}|${exp}|${name ?? ""}`));
  return `/api/files/local?${q}`;
}

export function verifyLocalLink(q: URLSearchParams) {
  const op = q.get("op") ?? "";
  const p = q.get("path") ?? "";
  const exp = Number(q.get("exp"));
  const name = q.get("name") ?? "";
  if (!isSafePath(p) || !exp || exp < Date.now() / 1000) return null;
  if (q.get("sig") !== signToken("localfile", `${op}|${p}|${exp}|${name}`)) return null;
  return { op, path: p, name };
}

export const localFile = (p: string) => path.join(LOCAL_ROOT, ...p.split("/"));

export async function writeLocalStream(p: string, body: ReadableStream<Uint8Array>) {
  await fs.mkdir(path.dirname(localFile(p)), { recursive: true });
  await pipeline(Readable.fromWeb(body as never), createWriteStream(localFile(p)));
}

function localStore(): Store {
  return {
    async uploadTarget(p, contentType) {
      return { url: localLink("put", p, 2 * 60 * 60), headers: { "content-type": contentType || "application/octet-stream" } };
    },
    async stat(p) {
      try {
        return { size: (await fs.stat(localFile(p))).size };
      } catch {
        return null;
      }
    },
    async read(p) {
      return fs.readFile(localFile(p));
    },
    async write(p, data) {
      await fs.mkdir(path.dirname(localFile(p)), { recursive: true });
      await fs.writeFile(localFile(p), data);
    },
    async signedUrl(p, seconds, downloadName) {
      return localLink("get", p, seconds, downloadName);
    },
    async remove(paths) {
      await Promise.all(paths.map((p) => fs.rm(localFile(p), { force: true })));
    },
  };
}

function missingStore(): Store {
  const no = (): never => {
    throw new Error("File storage not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  };
  return { uploadTarget: no, stat: no, read: no, write: no, signedUrl: no, remove: no };
}

export const storage: Store = usingSupabase ? supabaseStore() : isServerless ? missingStore() : localStore();

/** "My Logo (final).PNG" → "My-Logo-final.png" */
export function safeName(name: string) {
  const ext = path.extname(name).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 10);
  const base = path.basename(name, path.extname(name)).replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "file";
  return base + ext;
}
