import type { Application, ApplicationFilters, Lead, LeadFilters } from "./types";

export function applyFilters(apps: Application[], f: ApplicationFilters = {}) {
  const q = f.q?.trim().toLowerCase();
  return apps
    .filter((a) => !f.department || a.department === f.department)
    .filter((a) => !f.status || a.status === f.status)
    .filter(
      (a) =>
        !q ||
        [a.full_name, a.email, a.reference, a.phone, a.city].some((v) => v.toLowerCase().includes(q)),
    )
    .sort((a, b) =>
      f.sort === "oldest" ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at),
    );
}

export function applyLeadFilters(leads: Lead[], f: LeadFilters = {}) {
  const q = f.q?.trim().toLowerCase();
  return leads
    .filter((l) => !f.type || l.type === f.type)
    .filter((l) => !f.status || l.status === f.status)
    .filter((l) => !f.service || l.services.includes(f.service))
    .filter((l) => !q || [l.name, l.email, l.reference, l.phone, l.company, l.subject].some((v) => v.toLowerCase().includes(q)))
    .sort((a, b) =>
      f.sort === "oldest" ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at),
    );
}
