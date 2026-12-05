import { randomUUID } from "crypto";
import { paymentEvents } from "@/lib/billing";
import { validSignature } from "@/lib/paystack";
import { syncPaystackPayment } from "@/lib/paystack-sync";

/**
 * Paystack webhook — set this URL in Paystack → Settings → API Keys & Webhooks:
 *   https://<your-domain>/api/paystack/webhook
 * Signed with your secret key; unsigned or tampered requests are rejected.
 * Handling is idempotent: Paystack may send the same event several times.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get("x-paystack-signature"))) {
    return new Response("Invalid signature", { status: 401 });
  }
  let body: { event?: string; data?: { reference?: string } };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const reference = body.data?.reference ?? "";
  try {
    await paymentEvents.insert({
      id: randomUUID(),
      provider: "paystack",
      event: body.event ?? "unknown",
      reference,
      payload: body,
      received_at: new Date().toISOString(),
    });
    // Re-verify with Paystack rather than trusting the payload's status/amount.
    if (body.event === "charge.success" && reference) await syncPaystackPayment(reference);
  } catch (error) {
    console.error("[mg] paystack webhook failed", error);
    return new Response("Error", { status: 500 }); // Paystack will retry
  }
  return new Response("OK");
}
