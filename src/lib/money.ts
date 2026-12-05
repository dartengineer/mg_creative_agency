/**
 * Money helpers shared by server and browser code.
 * All amounts are stored as whole KOBO (₦1 = 100 kobo) to avoid rounding errors,
 * and because that's what Paystack expects.
 */

export type LineItem = { description: string; quantity: number; unit_price: number };

export type Totals = { subtotal: number; discount: number; tax: number; total: number };

export const MAX_KOBO = 100_000_000_000_00; // ₦100bn sanity cap

export function lineTotal(i: LineItem) {
  return Math.round(i.quantity * i.unit_price);
}

export function computeTotals(items: LineItem[], discount = 0, taxPercent = 0): Totals {
  const subtotal = items.reduce((sum, i) => sum + lineTotal(i), 0);
  const d = Math.min(Math.max(0, discount), subtotal);
  const tax = Math.round(((subtotal - d) * Math.max(0, taxPercent)) / 100);
  return { subtotal, discount: d, tax, total: subtotal - d + tax };
}

export function depositOf(total: number, percent: number) {
  return Math.round((total * Math.min(100, Math.max(0, percent))) / 100);
}

/** 125000050 → "₦1,250,000.50"; whole naira amounts drop the ".00". */
export function naira(kobo: number) {
  const whole = kobo % 100 === 0;
  return (
    "₦" +
    (kobo / 100).toLocaleString("en-NG", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })
  );
}

/** "1,250,000.5" / "₦1250000" → 125000050 kobo; NaN if not a valid amount. */
export function parseNaira(input: string | number | null | undefined): number {
  const cleaned = String(input ?? "").replace(/[₦,\s]/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return NaN;
  const kobo = Math.round(parseFloat(cleaned) * 100);
  return kobo > MAX_KOBO ? NaN : kobo;
}

/** Kobo → plain number string for an input box ("1250000.5"). */
export function koboToInput(kobo: number) {
  return kobo % 100 === 0 ? String(kobo / 100) : (kobo / 100).toFixed(2);
}
