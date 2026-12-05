"use server";

import { headers } from "next/headers";
import { db, newReference } from "@/lib/db";
import { isApplicationOpen } from "@/lib/internship";
import { configProblems } from "@/lib/env";
import { validateApplication, type ApplicationInput, type FieldErrors } from "@/lib/validation";

export type SubmitResult =
  | { ok: true; reference: string }
  | { ok: false; message: string; errors?: FieldErrors };

// Basic per-IP throttle to discourage spam (per server instance).
const recent = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > 5;
}

export async function submitApplication(input: ApplicationInput & { website?: string }): Promise<SubmitResult> {
  if (!isApplicationOpen()) return { ok: false, message: "Applications for this cohort have closed." };

  // Honeypot: real users never see or fill this field.
  if (input.website) return { ok: true, reference: newReference() };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (throttled(ip)) return { ok: false, message: "Too many submissions from your network. Please try again later." };

  const { errors, data } = validateApplication(input);
  if (!data) return { ok: false, message: "Please fix the highlighted fields.", errors };

  // Retry on the (very unlikely) chance of a duplicate reference.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const app = await db.create(data, newReference());
      // TODO: send confirmation email to applicant + notify recruitment admins (brief §13).
      return { ok: true, reference: app.reference };
    } catch (err) {
      if (attempt === 2) {
        console.error("[mg] failed to save application", err, configProblems());
        return { ok: false, message: "We couldn't save your application. Please try again in a moment." };
      }
    }
  }
  return { ok: false, message: "Unexpected error." };
}
