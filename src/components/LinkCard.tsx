"use client";

import { useState } from "react";

/** Shows a one-time invite/reset link with copy + share shortcuts (no email provider yet). */
export function LinkCard({ link, name, email, phone }: { link: string; name?: string; email?: string; phone?: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Hi${name ? ` ${name.split(" ")[0]}` : ""}, here is your secure link to access your MG Creative Agency account: ${link} (it expires in 7 days).`;
  const wa = phone ? phone.replace(/[^\d]/g, "").replace(/^0/, "234") : "";

  return (
    <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
      <p className="text-sm font-semibold text-emerald-900">Send this link to {name ?? "them"}:</p>
      <p className="mt-2 select-all break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-ink ring-1 ring-black/5">{link}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
        >
          {copied ? "Copied ✓" : "Copy link"}
        </button>
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100">
          Share on WhatsApp
        </a>
        {email && (
          <a href={`mailto:${email}?subject=${encodeURIComponent("Your MG Creative Agency account")}&body=${encodeURIComponent(text)}`} className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100">
            Send by email
          </a>
        )}
      </div>
      <p className="mt-2 text-xs text-emerald-800/70">For security this link is shown only now. You can create a new one at any time.</p>
    </div>
  );
}
