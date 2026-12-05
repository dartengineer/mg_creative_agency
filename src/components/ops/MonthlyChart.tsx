"use client";

import { useState } from "react";

type Row = { month: string; received: number; spent: number; net: number };

// Validated pair (categorical slots 1–2, light surface). Orange is < 3:1 → the table view below the chart carries the values.
const C = { received: "#257de0", spent: "#f47230" };
const naira = (kobo: number) => "₦" + Math.round(kobo / 100).toLocaleString("en-NG");
const short = (kobo: number) => {
  const n = kobo / 100;
  return n >= 1e6 ? `₦${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}m` : n >= 1e3 ? `₦${Math.round(n / 1e3)}k` : `₦${Math.round(n)}`;
};
const monthLabel = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });

/** Money in vs money out per month — grouped bars, one y-axis, hover for exact values. */
export function MonthlyChart({ rows }: { rows: Row[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...rows.flatMap((r) => [r.received, r.spent]));
  // Round the axis top to a tidy step.
  const mag = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(max / mag) * mag;
  const ticks = [0, top / 2, top];
  const H = 180;

  return (
    <figure className="space-y-3">
      <figcaption className="flex flex-wrap items-center gap-4 text-xs text-ink/60">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.received }} /> Received</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.spent }} /> Spent</span>
      </figcaption>
      <div className="relative flex gap-2">
        {/* y axis */}
        <div className="relative w-12 shrink-0 text-right text-[10px] text-ink/40" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: H - (t / top) * H }}>{short(t)}</span>
          ))}
        </div>
        <div className="relative flex-1" style={{ height: H }}>
          {ticks.map((t) => (
            <div key={t} className={`absolute inset-x-0 border-t ${t === 0 ? "border-ink/25" : "border-black/5"}`} style={{ top: H - (t / top) * H }} />
          ))}
          <div className="absolute inset-0 flex items-end">
            {rows.map((r, i) => (
              <div
                key={r.month}
                className={`relative flex h-full flex-1 items-end justify-center gap-[2px] rounded-t-md ${hover === i ? "bg-slate-100/80" : ""}`}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                aria-label={`${monthLabel(r.month)}: received ${naira(r.received)}, spent ${naira(r.spent)}`}
              >
                {(["received", "spent"] as const).map((k) => (
                  <div
                    key={k}
                    className="w-full max-w-5 rounded-t-[4px]"
                    style={{ height: r[k] ? Math.max(2, (r[k] / top) * H) : 0, background: C[k] }}
                  />
                ))}
                {hover === i && (
                  <div className={`pointer-events-none absolute top-1 z-10 w-44 rounded-xl bg-white p-3 text-xs shadow-lg ring-1 ring-black/10 ${rows.length < 3 ? "left-1/2 ml-6" : i >= rows.length / 2 ? "right-full mr-1" : "left-full ml-1"}`}>
                    <p className="mb-1 font-semibold text-ink">{monthLabel(r.month)}</p>
                    <p className="flex justify-between gap-2 text-ink/70"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: C.received }} />Received</span><b className="text-ink">{naira(r.received)}</b></p>
                    <p className="flex justify-between gap-2 text-ink/70"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: C.spent }} />Spent</span><b className="text-ink">{naira(r.spent)}</b></p>
                    <p className="mt-1 flex justify-between gap-2 border-t border-black/5 pt-1 text-ink/70">Net<b className="text-ink">{naira(r.net)}</b></p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ml-14 flex">
        {rows.map((r, i) => (
          <span key={r.month} className={`flex-1 text-center text-[10px] text-ink/45 ${rows.length > 8 && i % 2 ? "invisible sm:visible" : ""}`}>{monthLabel(r.month)}</span>
        ))}
      </div>
    </figure>
  );
}
