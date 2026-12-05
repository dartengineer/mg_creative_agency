/** Billing labels & status types — safe to import from browser code. */

export const QUOTE_STATUS_LABELS = {
  draft: "Draft",
  sent: "Awaiting response",
  accepted: "Accepted",
  declined: "Declined",
  superseded: "Replaced by new version",
  withdrawn: "Withdrawn",
} as const;
export type QuoteStatus = keyof typeof QUOTE_STATUS_LABELS;

export const INVOICE_KIND_LABELS = { deposit: "Deposit", balance: "Balance", full: "Full payment", other: "Invoice" } as const;
export type InvoiceKind = keyof typeof INVOICE_KIND_LABELS;

export const INVOICE_STATUS_LABELS = { unpaid: "Unpaid", part_paid: "Part paid", paid: "Paid", void: "Void" } as const;
export type InvoiceStatus = keyof typeof INVOICE_STATUS_LABELS;

export const PAYMENT_METHOD_LABELS = { paystack: "Paystack (card / transfer / USSD)", bank_transfer: "Bank transfer", cash: "Cash", pos: "POS", other: "Other" } as const;
export type PaymentMethod = keyof typeof PAYMENT_METHOD_LABELS;

/**
 * pending  — Paystack checkout started, not yet confirmed
 * claimed  — client says "I have sent the payment" (a notification ONLY; unlocks nothing)
 * success  — verified: by Paystack on the server, or by an administrator
 * failed   — Paystack reported failure / abandonment
 * rejected — an administrator could not find the claimed transfer
 */
export const PAYMENT_STATUS_LABELS = {
  pending: "Checkout started",
  claimed: "Awaiting confirmation",
  success: "Confirmed",
  failed: "Failed",
  rejected: "Not received",
} as const;
export type PaymentStatus = keyof typeof PAYMENT_STATUS_LABELS;
