import { NextResponse, type NextRequest } from "next/server";
import { syncPaystackPayment } from "@/lib/paystack-sync";

/**
 * Paystack sends the customer back here after checkout (?reference=…).
 * We do NOT trust this redirect: the payment is verified with Paystack server-side.
 */
export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference") ?? request.nextUrl.searchParams.get("trxref") ?? "";
  const back = (path: string) => NextResponse.redirect(new URL(path, request.url));
  if (!reference) return back("/portal");
  try {
    const { payment, outcome } = await syncPaystackPayment(reference);
    if (!payment) return back("/portal");
    return back(`/portal/invoices/${payment.invoice_id}?payment=${outcome}`);
  } catch (error) {
    console.error("[mg] paystack callback failed", error);
    return back("/portal?payment=error");
  }
}
