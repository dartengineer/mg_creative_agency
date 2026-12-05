import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

/**
 * Paystack (https://paystack.com/docs/api/) — server-side only.
 * The secret key never reaches the browser; every payment is verified by
 * calling Paystack from the server, never by trusting the redirect.
 */
const secret = () => process.env.PAYSTACK_SECRET_KEY ?? "";
/** Overridable for automated tests against a mock server. */
const base = () => (process.env.PAYSTACK_API_BASE || "https://api.paystack.co").replace(/\/+$/, "");

export const paystackEnabled = () => Boolean(secret());
export const paystackTestMode = () => secret().startsWith("sk_test_");

type PaystackResponse<T> = { status: boolean; message: string; data: T };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(base() + path, {
    ...init,
    headers: { Authorization: `Bearer ${secret()}`, "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const json = (await res.json().catch(() => null)) as PaystackResponse<T> | null;
  if (!res.ok || !json?.status) throw new Error(`Paystack: ${json?.message ?? `HTTP ${res.status}`}`);
  return json.data;
}

export async function initializeTransaction(input: {
  email: string;
  amount: number; // kobo
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amount,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });
}

export type VerifiedTransaction = {
  status: "success" | "failed" | "abandoned" | "reversed" | "ongoing" | "pending" | "processing" | "queued";
  reference: string;
  amount: number;
  currency: string;
  paid_at: string | null;
  channel: string;
  gateway_response: string;
};

export async function verifyTransaction(reference: string) {
  return call<VerifiedTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Checks the x-paystack-signature header (HMAC-SHA512 of the raw body with the secret key). */
export function validSignature(rawBody: string, signature: string | null) {
  if (!secret() || !signature) return false;
  const expected = createHmac("sha512", secret()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
