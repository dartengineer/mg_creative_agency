// Agency time zone for displaying and entering dates (Lagos has no DST, UTC+1).
export const TIMEZONE = "Africa/Lagos";
export const TZ_OFFSET = "+01:00";

export function formatDateTime(iso: string | null | undefined, withTime = true) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

/** ISO → value for <input type="datetime-local"> in agency time. */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 60 * 60 * 1000); // shift to UTC+1
  return d.toISOString().slice(0, 16);
}

/** Today (+ n days) as YYYY-MM-DD in agency time. */
export function isoDay(addDays = 0) {
  const d = new Date(Date.now() + 60 * 60 * 1000 + addDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}
