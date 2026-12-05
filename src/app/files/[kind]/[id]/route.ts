import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { files, loadVersionFor } from "@/lib/delivery";
import { getProjectFor, logEvent } from "@/lib/projects";
import { storage } from "@/lib/storage";

/**
 * The only way to reach a stored file. Checks who is asking, then redirects to a
 * short-lived signed URL. Clean finals reach clients only after release, and each
 * client download of a final file is written to the project's audit log.
 *   /files/preview/<versionId>   watermarked preview (inline)
 *   /files/final/<versionId>     clean original (download)
 *   /files/file/<fileId>         project file (download)
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/files/[kind]/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please sign in", { status: 401 });
  const { kind, id } = await ctx.params;
  const deny = () => new Response("Not found", { status: 404 });

  let target: { path: string; seconds: number; download?: string };
  if (kind === "file") {
    const f = await files.get(id);
    if (!f || !(await getProjectFor(user, f.project_id))) return deny();
    if (user.role === "client" && f.kind === "internal") return deny();
    target = { path: f.path, seconds: 120, download: request.nextUrl.searchParams.has("view") ? undefined : f.name };
  } else if (kind === "preview" || kind === "final") {
    const found = await loadVersionFor(user, id);
    if (!found) return deny();
    const { v, d, project, access } = found;
    if (kind === "preview") {
      if (!access.preview || !v.preview_path) return deny();
      target = { path: v.preview_path, seconds: 60 * 60 };
    } else {
      if (!access.final) return deny();
      target = { path: v.final_path, seconds: 120, download: v.final_name };
      if (user.role === "client") await logEvent(project.id, user.name, `Downloaded final file: ${d.title} v${v.version} (${v.final_name})`);
    }
  } else return deny();

  const url = await storage.signedUrl(target.path, target.seconds, target.download);
  const res = NextResponse.redirect(new URL(url, request.url), 302);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
