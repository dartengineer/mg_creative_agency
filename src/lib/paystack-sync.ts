import "server-only";
import { confirmPayment, payments, type Payment } from "./billing";
import { logEvent } from "./projects";
import { naira } from "./money";
import { verifyTransaction } from "./paystack";

export type SyncOutcome = "success" | "pending" | "failed" | "unknown";

/**
 * Asks Paystack for the real state of a transaction and applies it.
 * Used by both the browser redirect (callback) and the webhook; safe to run
 * any number of times — the payment is only ever confirmed once.
 */
export async function syncPaystackPayment(reference: string): Promise<{ payment: Payment | null; outcome: SyncOutcome }> {
  const [payment] = await payments.find({ provider_reference: reference });
  if (!payment || payment.method !== "paystack") return { payment: null, outcome: "unknown" };
  if (payment.status === "success") return { payment, outcome: "success" };

  const tx = await verifyTransaction(reference);
  const now = new Date().toISOString();

  if (tx.status === "success") {
    if (tx.currency !== "NGN" || tx.amount !== payment.amount) {
      // Never auto-confirm an amount we didn't ask for — leave it for an admin.
      const note = `Paystack reported ${tx.currency} ${tx.amount / 100} but ${naira(payment.amount)} was expected — check the Paystack dashboard.`;
      await payments.update(payment.id, { admin_note: note, updated_at: now });
      await logEvent(payment.project_id, "Paystack", `⚠ Amount mismatch on ${reference}: ${note}`);
      return { payment, outcome: "pending" };
    }
    const patch = { paid_on: (tx.paid_at ?? now).slice(0, 10), admin_note: `Paystack · ${tx.channel}` };
    for (const from of ["pending", "failed"] as const) {
      if (await confirmPayment(payment, from, patch, { name: "Paystack" })) break;
    }
    return { payment, outcome: "success" };
  }

  if (tx.status === "failed" || tx.status === "abandoned" || tx.status === "reversed") {
    await payments.updateWhere(
      { id: payment.id, status: "pending" },
      { status: "failed", admin_note: tx.gateway_response || tx.status, updated_at: now },
    );
    return { payment, outcome: "failed" };
  }
  return { payment, outcome: "pending" };
}
