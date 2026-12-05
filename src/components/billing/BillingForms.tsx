"use client";

import { useState } from "react";
import { acceptQuote, declineQuote, notifyTransfer, recordPayment, type BillingState } from "@/lib/billing-actions";
import { koboToInput } from "@/lib/money";
import { useFormAction } from "../useFormAction";
import { fieldCls } from "../AccountForms";

const btn = "rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60";
const btnGhost = "rounded-xl px-5 py-2.5 text-sm font-semibold text-brand-700 ring-1 ring-black/10 hover:bg-brand-50 disabled:opacity-60";
const label = "block text-xs font-medium text-ink/60";

function Feedback({ state }: { state: BillingState }) {
  if (state?.error) return <p className="text-sm font-medium text-rose-600" role="alert">{state.error}</p>;
  if (state?.ok) return <p className="text-sm font-medium text-emerald-700" role="status">{state.ok}</p>;
  return null;
}

export function QuoteResponse({ quoteId, clientName }: { quoteId: string; clientName: string }) {
  const [mode, setMode] = useState<"accept" | "decline">("accept");
  const [acceptState, accept, accepting] = useFormAction(acceptQuote, null);
  const [declineState, decline, declining] = useFormAction(declineQuote, null);
  if (declineState?.ok) return <Feedback state={declineState} />;
  return mode === "accept" ? (
    <form onSubmit={accept} className="space-y-4">
      <input type="hidden" name="quote_id" value={quoteId} />
      <label className={label}>
        Type your full name to accept
        <input name="full_name" required defaultValue={clientName} autoComplete="name" className={fieldCls} />
      </label>
      <label className="flex items-start gap-2.5 text-sm text-ink/75">
        <input type="checkbox" name="agree" required className="mt-0.5 size-4 rounded accent-brand-700" />
        I agree to the scope, price, timeline and payment terms in this quotation.
      </label>
      <Feedback state={acceptState} />
      <button disabled={accepting} className={`${btn} w-full`}>{accepting ? "Accepting…" : "Accept quotation"}</button>
      <button type="button" onClick={() => setMode("decline")} className="w-full text-sm font-medium text-ink/55 hover:text-brand-700">
        Not quite right? Request changes
      </button>
    </form>
  ) : (
    <form onSubmit={decline} className="space-y-4">
      <input type="hidden" name="quote_id" value={quoteId} />
      <label className={label}>
        What would you like changed?
        <textarea name="reason" rows={4} required placeholder="e.g. Could we drop the social kit and bring the price down?" className={`${fieldCls} resize-y`} />
      </label>
      <Feedback state={declineState} />
      <button disabled={declining} className={`${btn} w-full`}>{declining ? "Sending…" : "Send change request"}</button>
      <button type="button" onClick={() => setMode("accept")} className="w-full text-sm font-medium text-ink/55 hover:text-brand-700">
        ← Back
      </button>
    </form>
  );
}

export function TransferNoticeForm({ invoiceId, due, today }: { invoiceId: string; due: number; today: string }) {
  const [state, onSubmit, pending] = useFormAction(notifyTransfer, null);
  if (state?.ok) return <Feedback state={state} />;
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          Amount sent (₦)
          <input name="amount" required inputMode="decimal" defaultValue={koboToInput(due)} className={fieldCls} />
        </label>
        <label className={label}>
          Date sent
          <input name="paid_on" type="date" required defaultValue={today} max={today} className={fieldCls} />
        </label>
      </div>
      <label className={label}>
        Sender name / bank (helps us find it)
        <input name="payer_note" placeholder="e.g. GlowCo Ltd, GTBank" className={fieldCls} />
      </label>
      <Feedback state={state} />
      <button disabled={pending} className={`${btnGhost} w-full`}>{pending ? "Sending…" : "I have sent the payment"}</button>
      <p className="text-xs text-ink/45">This lets our team know to check. Your invoice updates once the payment is confirmed.</p>
    </form>
  );
}

export function RecordPaymentForm({ invoiceId, due, today }: { invoiceId: string; due: number; today: string }) {
  const [state, onSubmit, pending] = useFormAction(recordPayment, null);
  return (
    <form key={state?.ok ?? "form"} onSubmit={onSubmit} className="space-y-3">
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          Amount received (₦)
          <input name="amount" required inputMode="decimal" defaultValue={koboToInput(due)} className={fieldCls} />
        </label>
        <label className={label}>
          Date received
          <input name="paid_on" type="date" required defaultValue={today} className={fieldCls} />
        </label>
      </div>
      <label className={label}>
        Method
        <select name="method" defaultValue="bank_transfer" className={fieldCls}>
          <option value="bank_transfer">Bank transfer</option>
          <option value="cash">Cash</option>
          <option value="pos">POS</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label className={label}>
        Note (e.g. bank reference)
        <input name="admin_note" className={fieldCls} />
      </label>
      <Feedback state={state} />
      <button disabled={pending} className={`${btn} w-full`}>{pending ? "Recording…" : "Record verified payment"}</button>
    </form>
  );
}

export function PrintButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className ?? btnGhost}>
      Print / Save as PDF
    </button>
  );
}
