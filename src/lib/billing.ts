import "server-only";
import { randomUUID } from "crypto";
import { table } from "./db/table";
import { newReference } from "./db";
import { isoDay } from "./format";
import { computeTotals, naira, type LineItem } from "./money";
import { logEvent, markRead, messages, milestones, projects, type Project } from "./projects";
import { isManager, users, type SafeUser } from "./users";
import {
  INVOICE_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  type InvoiceKind,
  type InvoiceStatus,
  type PaymentMethod,
  type PaymentStatus,
  type QuoteStatus,
} from "./billing-labels";

export * from "./billing-labels";

/* ───────────────────────── Types ───────────────────────── */

export type Quotation = {
  id: string;
  reference: string;
  version: number;
  project_id: string;
  client_id: string;
  title: string;
  summary: string;
  deliverables: string;
  timeline: string;
  revisions: number;
  items: LineItem[];
  discount: number;
  tax_percent: number;
  deposit_percent: number;
  total: number;
  valid_until: string | null;
  terms: string;
  status: QuoteStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  sent_at: string | null;
  responded_at: string | null;
  accepted_name: string | null;
  decline_reason: string | null;
};

export type Invoice = {
  id: string;
  reference: string;
  project_id: string;
  client_id: string;
  quotation_id: string | null;
  kind: InvoiceKind;
  title: string;
  items: LineItem[];
  amount: number;
  amount_paid: number;
  status: InvoiceStatus;
  due_date: string | null;
  notes: string;
  issued_by: string;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
};

export type Payment = {
  id: string;
  invoice_id: string;
  project_id: string;
  client_id: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  provider_reference: string | null;
  receipt_number: string | null;
  payer_note: string;
  paid_on: string | null;
  admin_note: string;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Raw payment-provider notifications, kept for the audit trail. */
export type PaymentEvent = { id: string; provider: string; event: string; reference: string; payload: unknown; received_at: string };

export const quotations = table<Quotation>("quotations");
export const invoices = table<Invoice>("invoices");
export const payments = table<Payment>("payments");
export const paymentEvents = table<PaymentEvent>("payment_events");

/* ───────────────────────── Helpers ───────────────────────── */

const today = () => isoDay();

export function isQuoteExpired(q: Pick<Quotation, "status" | "valid_until">) {
  return q.status === "sent" && Boolean(q.valid_until) && q.valid_until! < today();
}

export function quoteTotals(q: Pick<Quotation, "items" | "discount" | "tax_percent">) {
  return computeTotals(q.items, q.discount, q.tax_percent);
}

export const outstanding = (inv: Pick<Invoice, "amount" | "amount_paid" | "status">) =>
  inv.status === "void" ? 0 : Math.max(0, inv.amount - inv.amount_paid);

/** Managers see all billing; clients only their own (never drafts); staff none. */
export function canSeeQuote(user: SafeUser, q: Quotation) {
  if (isManager(user)) return true;
  return user.role === "client" && q.client_id === user.id && q.status !== "draft";
}
export function canSeeInvoice(user: SafeUser, inv: Invoice) {
  if (isManager(user)) return true;
  return user.role === "client" && inv.client_id === user.id;
}

export async function quoteFor(user: SafeUser, id: string) {
  const q = await quotations.get(id);
  return q && canSeeQuote(user, q) ? q : null;
}
export async function invoiceFor(user: SafeUser, id: string) {
  const inv = await invoices.get(id);
  return inv && canSeeInvoice(user, inv) ? inv : null;
}

export async function billingForProject(projectId: string, forClient: boolean) {
  const [qs, invs, pays] = await Promise.all([
    quotations.find({ project_id: projectId }, { order: "created_at", desc: true }),
    invoices.find({ project_id: projectId }, { order: "created_at" }),
    payments.find({ project_id: projectId }, { order: "created_at", desc: true }),
  ]);
  const quotes = forClient ? qs.filter((q) => q.status !== "draft") : qs;
  const accepted = qs.find((q) => q.status === "accepted") ?? null;
  const live = invs.filter((i) => i.status !== "void");
  const paid = live.reduce((s, i) => s + i.amount_paid, 0);
  const invoiced = live.reduce((s, i) => s + i.amount, 0);
  return {
    quotes,
    accepted,
    invoices: invs,
    payments: pays,
    summary: {
      contract: accepted?.total ?? null,
      invoiced,
      paid,
      outstanding: live.reduce((s, i) => s + outstanding(i), 0),
      /** Part of the accepted quotation not yet invoiced (normally the balance). */
      uninvoiced: accepted ? Math.max(0, accepted.total - live.filter((i) => i.quotation_id === accepted.id).reduce((s, i) => s + i.amount, 0)) : 0,
      claims: pays.filter((p) => p.status === "claimed").length,
    },
  };
}

/** Posts an automatic, client-visible note into the project conversation. */
export async function postUpdate(project: Pick<Project, "id">, sender: Pick<SafeUser, "id" | "name" | "role">, body: string) {
  await messages.insert({
    id: randomUUID(),
    project_id: project.id,
    sender_id: sender.id,
    sender_name: sender.name,
    sender_role: sender.role,
    body,
    internal: false,
    created_at: new Date().toISOString(),
  });
  await markRead(sender.id, project.id);
  await projects.update(project.id, { updated_at: new Date().toISOString() });
}

export async function createInvoice(
  input: Pick<Invoice, "project_id" | "client_id" | "quotation_id" | "kind" | "title" | "items" | "due_date" | "notes">,
  actor: string,
) {
  const now = new Date().toISOString();
  const amount = computeTotals(input.items).total;
  const inv: Invoice = {
    ...input,
    id: randomUUID(),
    reference: newReference("INV"),
    amount,
    amount_paid: 0,
    status: "unpaid",
    issued_by: actor,
    created_at: now,
    updated_at: now,
    paid_at: null,
  };
  await invoices.insert(inv);
  await logEvent(input.project_id, actor, `Invoice ${inv.reference} issued: ${INVOICE_KIND_LABELS[inv.kind]} ${naira(amount)}`);
  return inv;
}

/**
 * Re-derives amount_paid/status from confirmed payments. Compare-and-set with a
 * few retries, so two payments confirmed at the same moment both get counted.
 * becamePaid is true only for the one call that moved the invoice into "paid".
 */
async function recomputeInvoice(invoiceId: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const inv = await invoices.get(invoiceId);
    if (!inv || inv.status === "void") return { inv, becamePaid: false };
    const confirmed = await payments.find({ invoice_id: invoiceId, status: "success" });
    const paid = confirmed.reduce((s, p) => s + p.amount, 0);
    const status: InvoiceStatus = paid >= inv.amount ? "paid" : paid > 0 ? "part_paid" : "unpaid";
    if (paid === inv.amount_paid && status === inv.status) return { inv, becamePaid: false };
    const now = new Date().toISOString();
    const changed = await invoices.updateWhere(
      { id: inv.id, status: inv.status, amount_paid: inv.amount_paid },
      { amount_paid: paid, status, updated_at: now, paid_at: status === "paid" ? (inv.paid_at ?? now) : null },
    );
    if (changed) return { inv: { ...inv, amount_paid: paid, status }, becamePaid: status === "paid" };
  }
  return { inv: await invoices.get(invoiceId), becamePaid: false };
}

/**
 * Moves a payment to "success" exactly once, then updates the invoice and project.
 * Returns false if another request (e.g. Paystack webhook vs. redirect) already did it,
 * so repeated notifications never double-count a payment.
 */
export async function confirmPayment(
  payment: Payment,
  fromStatus: PaymentStatus,
  patch: Partial<Payment>,
  actor: { name: string; user?: Pick<SafeUser, "id" | "name" | "role"> },
) {
  const now = new Date().toISOString();
  const receipt = newReference("RCT");
  const moved = await payments.updateWhere(
    { id: payment.id, status: fromStatus },
    { ...patch, status: "success", receipt_number: receipt, verified_at: now, updated_at: now },
  );
  if (!moved) return false;

  const amount = patch.amount ?? payment.amount;
  await logEvent(payment.project_id, actor.name, `Payment confirmed: ${naira(amount)} via ${PAYMENT_METHOD_LABELS[payment.method]} (receipt ${receipt})`);
  const { inv, becamePaid } = await recomputeInvoice(payment.invoice_id);
  const project = await projects.get(payment.project_id);
  if (!inv || !project) return true;

  const client = await users.get(payment.client_id);
  const speaker = actor.user ?? (client ? { id: client.id, name: client.name, role: client.role } : null);
  if (speaker) {
    const byAdmin = actor.user && actor.user.role !== "client";
    await postUpdate(
      project,
      speaker,
      byAdmin
        ? `✅ Payment confirmed: ${naira(amount)} received for invoice ${inv.reference}. Receipt ${receipt}. Thank you!`
        : `✅ Paid ${naira(amount)} online for invoice ${inv.reference} (receipt ${receipt}).`,
    );
  }

  if (becamePaid) {
    await logEvent(project.id, "System", `Invoice ${inv.reference} fully paid`);
    if ((inv.kind === "deposit" || inv.kind === "full") && project.status === "awaiting_deposit") {
      await projects.update(project.id, { status: "scheduled", updated_at: new Date().toISOString() });
      await logEvent(project.id, "System", "Status: Awaiting Deposit → Scheduled (deposit verified)");
      const ms = await milestones.find({ project_id: project.id, done: false });
      const depositMs = ms.find((m) => /deposit/i.test(m.title));
      if (depositMs) await milestones.update(depositMs.id, { done: true });
    }
    if (inv.kind === "balance") await logEvent(project.id, "System", "Balance paid — final files can now be released");
  }
  return true;
}

/** Client + project details printed on quotes, invoices and receipts. */
export async function docContext(clientId: string, projectId: string) {
  const [client, project] = await Promise.all([users.get(clientId), projects.get(projectId)]);
  return {
    client: client ? { name: client.name, company: client.company, email: client.email, phone: client.phone } : null,
    project: project ? { id: project.id, title: project.title, reference: project.reference } : null,
  };
}
