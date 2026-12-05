import { promises as fs, createReadStream } from "fs";
import { Readable } from "stream";
import { isServerless } from "@/lib/env";
import { localFile, verifyLocalLink, writeLocalStream } from "@/lib/storage";

/** DEVELOPMENT ONLY: stands in for Supabase Storage's signed upload/download URLs. */
const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", pdf: "application/pdf" };

export async function GET(request: Request) {
  if (isServerless) return new Response("Not found", { status: 404 });
  const link = verifyLocalLink(new URL(request.url).searchParams);
  if (!link || link.op !== "get") return new Response("Link expired", { status: 403 });
  const file = localFile(link.path);
  let size: number;
  try {
    size = (await fs.stat(file)).size;
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const type = TYPES[link.path.split(".").pop()!.toLowerCase()] ?? "application/octet-stream";
  const headers: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "private, no-store" };
  if (link.name) headers["Content-Disposition"] = `attachment; filename="${link.name.replace(/"/g, "")}"`;
  // Range requests so videos can seek.
  const m = /bytes=(\d*)-(\d*)/.exec(request.headers.get("range") ?? "");
  if (m) {
    const start = m[1] ? Number(m[1]) : 0;
    const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    return new Response(Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream, {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, { headers: { ...headers, "Content-Length": String(size) } });
}

export async function PUT(request: Request) {
  if (isServerless) return new Response("Not found", { status: 404 });
  const link = verifyLocalLink(new URL(request.url).searchParams);
  if (!link || link.op !== "put" || !request.body) return new Response("Link expired", { status: 403 });
  await writeLocalStream(link.path, request.body);
  return new Response("OK");
}
