import type { Application, ApplicationFilters } from "./types";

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
