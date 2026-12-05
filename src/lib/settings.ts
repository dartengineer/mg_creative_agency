import "server-only";
import { unstable_cache } from "next/cache";
import { table } from "./db/table";
import { agency as agencyDefaults, billing as billingDefaults } from "./site";

/**
 * Agency settings editable by the Super Administrator at /admin/settings (brief §9 "Settings").
 * Anything not saved yet falls back to the defaults in src/lib/site.ts.
 */
export type AgencySettings = {
  agency: {
    email: string;
    phone: string;
    whatsapp: string;
    location: string;
    hours: string;
    socials: { label: string; href: string }[];
  };
  billing: {
    legalName: string;
    address: string;
    rcNumber: string;
    depositPercent: number;
    vatPercent: number;
    quoteValidDays: number;
    bank: { bankName: string; accountName: string; accountNumber: string };
    defaultTerms: string;
  };
};

type SettingsRow = { id: string; data: Partial<AgencySettings>; updated_at: string; updated_by: string };
export const settingsTable = table<SettingsRow>("settings");
export const SETTINGS_ID = "agency";
export const SETTINGS_TAG = "settings";

export const DEFAULT_SETTINGS: AgencySettings = {
  agency: {
    email: agencyDefaults.email,
    phone: agencyDefaults.phone,
    whatsapp: agencyDefaults.whatsapp,
    location: agencyDefaults.location,
    hours: agencyDefaults.hours,
    socials: agencyDefaults.socials,
  },
  billing: { ...billingDefaults, bank: { ...billingDefaults.bank } },
};

export function mergeSettings(saved: Partial<AgencySettings> | null | undefined): AgencySettings {
  const a = saved?.agency ?? {};
  const b = saved?.billing ?? {};
  return {
    agency: { ...DEFAULT_SETTINGS.agency, ...a },
    billing: { ...DEFAULT_SETTINGS.billing, ...b, bank: { ...DEFAULT_SETTINGS.billing.bank, ...(b as Partial<AgencySettings["billing"]>).bank } },
  };
}

async function loadSaved() {
  try {
    return (await settingsTable.get(SETTINGS_ID)) ?? null;
  } catch (e) {
    // Table not created yet (migration 006 not run) — use the defaults rather than break the site.
    console.error("[settings] using defaults:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Cached across requests; saving settings invalidates the "settings" tag (incl. static pages). */
export const getSettings = unstable_cache(async () => mergeSettings((await loadSaved())?.data), ["agency-settings-v1"], { tags: [SETTINGS_TAG] });

/** Uncached, with who saved it last — for the settings page itself. */
export async function getSettingsRecord() {
  const row = await loadSaved();
  return { settings: mergeSettings(row?.data), updatedAt: row?.updated_at ?? null, updatedBy: row?.updated_by ?? null };
}

/** True when the defaults in site.ts are still in use for something that prints on documents. */
export function missingSettings(s: AgencySettings) {
  const out: string[] = [];
  if (s.agency.phone === DEFAULT_SETTINGS.agency.phone && /0000/.test(s.agency.phone)) out.push("phone number");
  if (!s.billing.bank.accountNumber) out.push("bank account (bank transfer is hidden until set)");
  return out;
}
