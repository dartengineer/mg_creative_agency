"use server";

import { headers } from "next/headers";
import { leadsDb, newReference } from "@/lib/db";
import { configProblems } from "@/lib/env";
import { validateLead, type LeadInput } from "@/lib/leads";

export type LeadResult =
  | { ok: true; reference: string }
  | { ok: false; message: string; errors?: Record<string, string> };

const recent = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > 8;
}

export async function submitLead(input: LeadInput & { website?: string }): Promise<LeadResult> {
  const prefix = input.type === "contact" ? "MGC" : "MGP";
  if (input.website) return { ok: true, reference: newReference(prefix) }; // honeypot

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (throttled(ip)) return { ok: false, message: "Too many submissions from your network. Please try again later." };

  const { errors, data } = validateLead(input);
  if (!data) return { ok: false, message: "Please fix the highlighted fields.", errors };

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const lead = await leadsDb.create(data, newReference(prefix));
      // TODO: email the visitor a copy + notify the business development team (brief §13).
      return { ok: true, reference: lead.reference };
    } catch (err) {
      if (attempt === 2) {
        console.error("[mg] failed to save lead", err, configProblems());
        return { ok: false, message: "We couldn't send your message. Please try again, or email us directly." };
      }
    }
  }
  return { ok: false, message: "Unexpected error." };
}
