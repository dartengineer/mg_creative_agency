"use client";

import { prepareUpload, type Purpose, type Ticket } from "@/lib/delivery-actions";

/**
 * Uploads one file straight to storage (Supabase signed URL in production),
 * reporting progress. Returns the signed ticket the server needs to register it.
 */
export async function uploadFile(projectId: string, purpose: Purpose, file: File, onProgress?: (pct: number) => void): Promise<Ticket> {
  const prep = await prepareUpload({ projectId, purpose, name: file.name, size: file.size, mime: file.type });
  if ("error" in prep && prep.error) throw new Error(prep.error);
  const { target, ticket } = prep as { target: { url: string; headers: Record<string, string> }; ticket: Ticket };
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", target.url);
    for (const [k, v] of Object.entries(target.headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status}). Please try again.`)));
    xhr.onerror = () => reject(new Error("Upload failed — check your connection and try again."));
    xhr.send(file);
  });
  return ticket;
}
