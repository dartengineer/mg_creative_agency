"use server";

import { randomBytes, randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireManager, requireUser } from "./auth";
import { newReference } from "./db";
import {
  billingForProject,
  confirmPayment,
  createInvoice,
  invoiceFor,
  invoices,
  isQuoteExpired,
  outstanding,
  payments,
  postUpdate,
  quoteFor,
  quotations,
  type Invoice,
  type Payment,
  type PaymentMethod,
  type Quotation,
} from "./billing";
import { computeTotals, depositOf, MAX_KOBO, naira, parseNaira, type LineItem } from "./money";
import { initializeTransaction, paystackEnabled } from "./paystack";
import { logEvent, projects } from "./projects";
import { siteUrl } from "./site-url";
import { isoDay } from "./format";
import { users, type SafeUser } from "./users";

export type BillingState = { error?: string; ok?: string } | null;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const s = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const dateOrNull = (v: string) => (DATE_RE.test(v) ? v : null);
const today = () => isoDay();
const num = (v: string, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

function refreshAll(projectId: string) {
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath(`/portal/projects/${projectId}`);
  revalidatePath("/admin/finance");
}

/** Line items arrive as JSON from the editor: [{ description, quantity, unit_price (kobo) }]. */
function parseItems(raw: string): LineItem[] | string {
  let data: unknown;
  try {
    data = JSON.parse(raw || "[]");
  } catch {
    return "Couldn't read the line items.";
  }
  if (!Array.isArray(data)) return "Couldn't read the line items.";
  const items: LineItem[] = [];
  for (const row of data.slice(0, 50)) {
    const description = String(row?.description ?? "").trim().slice(0, 300);
    const quantity = Number(row?.quantity);
    const unit = Number(row?.unit_price);
    if (!description && !unit) continue; // ignore blank rows
    if (!description) return "Every line item needs a description.";
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 10_000) return `Check the quantity for “${description}”.`;
    if (!Number.isInteger(unit) || unit < 0 || unit > MAX_KOBO) return `Check the price for “${description}”.`;
    items.push({ description, quantity: Math.round(quantity * 100) / 100, unit_price: unit });
  }
  if (!items.length) return "Add at least one line item.";
  return items;
}

/* ───────────────────────── Quotations (agency) ───────────────────────── */

async function sendQuoteInternal(q: Quotation, me: SafeUser) {
  const now = new Date().toISOString();
  const moved = await quotations.updateWhere({ id: q.id, status: "draft" }, { status: "sent", sent_at: now, updated_at: now });
  if (!moved) return;
  // Older versions of the same quotation can no longer be accepted.
  for (const old of await quotations.find({ reference: q.reference, status: "sent" }))
    if (old.id !== q.id) await quotations.update(old.id, { status: "superseded", updated_at: now });
  await logEvent(q.project_id, me.name, `Quotation ${q.reference}${q.version > 1 ? ` v${q.version}` : ""} sent: ${naira(q.total)}`);
  await postUpdate(
    { id: q.project_id },
    me,
    `📄 ${q.version > 1 ? "An updated" : "Your"} quotation is ready: “${q.title}” — ${naira(q.total)}.\nReview and accept it here: ${await siteUrl()}/portal/quotes/${q.id}`,
  );
  refreshAll(q.project_id);
}

export async function saveQuote(_prev: BillingState, fd: FormData): Promise<BillingState> {
  const me = await requireManager();
  const project = await projects.get(s(fd, "project_id", 60));
  if (!project) return { error: "Project not found." };

  const existingId = s(fd, "quote_id", 60);
  const existing = existingId ? await quotations.get(existingId) : null;
  if (existingId && (!existing || existing.project_id !== project.id)) return { error: "Quotation not found." };
  if (existing && existing.status !== "draft") return { error: "Only drafts can be edited. Use “Revise” to make a new version." };

  const title = s(fd, "title", 160);
  if (title.length < 3) return { error: "Please give the quotation a title." };
  const items = parseItems(String(fd.get("items") ?? ""));
  if (typeof items === "string") return { error: items };
  const discount = parseNaira(s(fd, "discount", 20) || "0");
  if (Number.isNaN(discount)) return { error: "Check the discount amount." };
  const taxPercent = num(s(fd, "tax_percent", 6), 0, 50, 0);
  const depositPercent = Math.round(num(s(fd, "deposit_percent", 6), 0, 100, 50));
  const totals = computeTotals(items, discount, taxPercent);
  const intent = s(fd, "intent", 10);
  if (intent === "send" && totals.total <= 0) return { error: "The total must be more than ₦0 to send." };

  const now = new Date().toISOString();
  const fields = {
    title,
    summary: s(fd, "summary", 5000),
    deliverables: s(fd, "deliverables", 5000),
    timeline: s(fd, "timeline", 300),
    revisions: Math.round(num(s(fd, "revisions", 4), 0, 50, 2)),
    items,
    discount: totals.discount,
    tax_percent: taxPercent,
    deposit_percent: depositPercent,
    total: totals.total,
    valid_until: dateOrNull(s(fd, "valid_until", 10)),
    terms: s(fd, "terms", 5000),
    updated_at: now,
  };

  let quote: Quotation;
  if (existing) {
    await quotations.update(existing.id, fields);
    quote = { ...existing, ...fields };
    await logEvent(project.id, me.name, `Quotation ${quote.reference} draft updated`);
  } else {
    quote = {
      ...fields,
      id: randomUUID(),
      reference: newReference("MGQ"),
      version: 1,
      project_id: project.id,
      client_id: project.client_id,
      status: "draft",
      created_by: me.name,
      created_at: now,
      sent_at: null,
      responded_at: null,
      accepted_name: null,
      decline_reason: null,
    };
    await quotations.insert(quote);
    await logEvent(project.id, me.name, `Quotation ${quote.reference} drafted: ${naira(quote.total)}`);
  }
  if (intent === "send") await sendQuoteInternal(quote, me);
  refreshAll(project.id);
  redirect(`/admin/quotes/${quote.id}${intent === "send" ? "?sent=1" : "?saved=1"}`);
}

export async function sendQuote(fd: FormData) {
  const me = await requireManager();
  const q = await quotations.get(s(fd, "quote_id", 60));
  if (!q || q.status !== "draft") return;
  if (q.total <= 0) return;
  await sendQuoteInternal(q, me);
  redirect(`/admin/quotes/${q.id}?sent=1`);
}

export async function deleteDraftQuote(fd: FormData) {
  const me = await requireManager();
  const q = await quotations.get(s(fd, "quote_id", 60));
  if (!q || q.status !== "draft") return;
  await quotations.remove({ id: q.id, status: "draft" });
  await logEvent(q.project_id, me.name, `Draft quotation ${q.reference} v${q.version} deleted`);
  refreshAll(q.project_id);
  redirect(`/admin/projects/${q.project_id}`);
}

/** Copies a sent/declined/withdrawn quotation into a new draft version. */
export async function reviseQuote(fd: FormData) {
  const me = await requireManager();
  const q = await quotations.get(s(fd, "quote_id", 60));
  if (!q || q.status === "draft" || q.status === "accepted") return;
  const versions = await quotations.find({ reference: q.reference });
  const draft = versions.find((v) => v.status === "draft");
  if (draft) redirect(`/admin/quotes/${draft.id}`);
  const now = new Date().toISOString();
  const copy: Quotation = {
    ...q,
    id: randomUUID(),
    version: Math.max(...versions.map((v) => v.version)) + 1,
    status: "draft",
    created_by: me.name,
    created_at: now,
    updated_at: now,
    sent_at: null,
    responded_at: null,
    accepted_name: null,
    decline_reason: null,
    valid_until: q.valid_until && q.valid_until >= today() ? q.valid_until : null,
  };
  await quotations.insert(copy);
  await logEvent(q.project_id, me.name, `Quotation ${q.reference} v${copy.version} started (revision)`);
  redirect(`/admin/quotes/${copy.id}`);
}

export async function withdrawQuote(fd: FormData) {
  const me = await requireManager();
  const q = await quotations.get(s(fd, "quote_id", 60));
  if (!q) return;
  const moved = await quotations.updateWhere({ id: q.id, status: "sent" }, { status: "withdrawn", updated_at: new Date().toISOString() });
  if (!moved) return;
  await logEvent(q.project_id, me.name, `Quotation ${q.reference} v${q.version} withdrawn`);
  await postUpdate({ id: q.project_id }, me, `Quotation ${q.reference} has been withdrawn. We'll be in touch with an update.`);
  refreshAll(q.project_id);
  revalidatePath(`/admin/quotes/${q.id}`);
}

/* ───────────────────────── Quotations (client) ───────────────────────── */

export async function acceptQuote(_prev: BillingState, fd: FormData): Promise<BillingState> {
  const me = await requireUser(["client"]);
  const q = await quoteFor(me, s(fd, "quote_id", 60));
  if (!q) return { error: "Quotation not found." };
  if (q.status !== "sent") return { error: "This quotation can no longer be accepted." };
  if (isQuoteExpired(q)) return { error: "This quotation has expired. Please message us for an updated one." };
  const name = s(fd, "full_name", 120);
  if (name.length < 2) return { error: "Please type your full name to accept." };
  if (fd.get("agree") !== "on") return { error: "Please tick the box to confirm you agree to the terms." };

  const now = new Date().toISOString();
  // Conditional update: a double-click or second tab can't accept twice.
  const moved = await quotations.updateWhere({ id: q.id, status: "sent" }, { status: "accepted", accepted_name: name, responded_at: now, updated_at: now });
  if (!moved) return { error: "This quotation has already been answered." };

  for (const other of await quotations.find({ project_id: q.project_id, status: "sent" }))
    await quotations.update(other.id, { status: "withdrawn", updated_at: now });
  await logEvent(q.project_id, me.name, `Quotation ${q.reference} v${q.version} accepted by “${name}”: ${naira(q.total)}`);

  let invoice: Invoice | null = null;
  const pct = q.deposit_percent;
  if (pct > 0) {
    const full = pct >= 100;
    invoice = await createInvoice(
      {
        project_id: q.project_id,
        client_id: q.client_id,
        quotation_id: q.id,
        kind: full ? "full" : "deposit",
        title: full ? `Payment — ${q.title}` : `${pct}% deposit — ${q.title}`,
        items: [{ description: full ? `${q.title} (quotation ${q.reference})` : `${pct}% deposit for “${q.title}” (quotation ${q.reference})`, quantity: 1, unit_price: depositOf(q.total, pct) }],
        due_date: today(),
        notes: full ? "" : `The remaining ${100 - pct}% balance is invoiced when the work is ready for final delivery.`,
      },
      "System",
    );
  }
  await postUpdate(
    { id: q.project_id },
    me,
    `✅ I've accepted quotation ${q.reference} (${naira(q.total)}).${invoice ? ` Invoice ${invoice.reference} for ${naira(invoice.amount)} is ready to pay.` : ""}`,
  );
  refreshAll(q.project_id);
  redirect(invoice ? `/portal/invoices/${invoice.id}?accepted=1` : `/portal/quotes/${q.id}`);
}

export async function declineQuote(_prev: BillingState, fd: FormData): Promise<BillingState> {
  const me = await requireUser(["client"]);
  const q = await quoteFor(me, s(fd, "quote_id", 60));
  if (!q || q.status !== "sent") return { error: "This quotation can no longer be changed." };
  const reason = s(fd, "reason", 2000);
  if (reason.length < 3) return { error: "Please tell us what you'd like changed, so we can update the quotation." };
  const now = new Date().toISOString();
  const moved = await quotations.updateWhere({ id: q.id, status: "sent" }, { status: "declined", decline_reason: reason, responded_at: now, updated_at: now });
  if (!moved) return { error: "This quotation has already been answered." };
  await logEvent(q.project_id, me.name, `Quotation ${q.reference} v${q.version} declined`);
  await postUpdate({ id: q.project_id }, me, `✏️ I've asked for changes to quotation ${q.reference}:\n${reason}`);
  refreshAll(q.project_id);
  revalidatePath(`/portal/quotes/${q.id}`);
  return { ok: "Thanks — we've let the team know. You'll get an updated quotation soon." };
}

/* ───────────────────────── Invoices (agency) ───────────────────────── */

export async function createCustomInvoice(_prev: BillingState, fd: FormData): Promise<BillingState> {
  const me = await requireManager();
  const project = await projects.get(s(fd, "project_id", 60));
  if (!project) return { error: "Project not found." };
  const title = s(fd, "title", 160);
  if (title.length < 3) return { error: "Please give the invoice a title." };
  const items = parseItems(String(fd.get("items") ?? ""));
  if (typeof items === "string") return { error: items };
  if (computeTotals(items).total <= 0) return { error: "The invoice total must be more than ₦0." };
  const kind = s(fd, "kind", 10) === "balance" ? "balance" : "other";
  const inv = await createInvoice(
    {
      project_id: project.id,
      client_id: project.client_id,
      quotation_id: null,
      kind,
      title,
      items,
      due_date: dateOrNull(s(fd, "due_date", 10)),
      notes: s(fd, "notes", 2000),
    },
    me.name,
  );
  await postUpdate(project, me, `🧾 New invoice ${inv.reference}: “${inv.title}” — ${naira(inv.amount)}.\nView and pay: ${await siteUrl()}/portal/invoices/${inv.id}`);
  refreshAll(project.id);
  redirect(`/admin/invoices/${inv.id}`);
}

/** Invoices whatever is left of the accepted quotation (normally the 50% balance). */
export async function issueBalanceInvoice(fd: FormData) {
  const me = await requireManager();
  const project = await projects.get(s(fd, "project_id", 60));
  if (!project) return;
  const { accepted, summary } = await billingForProject(project.id, false);
  if (!accepted || summary.uninvoiced <= 0) return;
  const inv = await createInvoice(
    {
      project_id: project.id,
      client_id: project.client_id,
      quotation_id: accepted.id,
      kind: "balance",
      title: `Balance — ${accepted.title}`,
      items: [{ description: `Balance for “${accepted.title}” (quotation ${accepted.reference})`, quantity: 1, unit_price: summary.uninvoiced }],
      due_date: dateOrNull(s(fd, "due_date", 10)) ?? today(),
      notes: "Your final, unwatermarked files are released once this balance has been verified.",
    },
    me.name,
  );
  if (!["released", "completed", "awaiting_balance"].includes(project.status)) {
    await projects.update(project.id, { status: "awaiting_balance", updated_at: new Date().toISOString() });
    await logEvent(project.id, me.name, "Status → Awaiting Balance");
  }
  await postUpdate(
    project,
    me,
    `🎉 Your work is ready for final delivery. Balance invoice ${inv.reference}: ${naira(inv.amount)}.\nView and pay: ${await siteUrl()}/portal/invoices/${inv.id}`,
  );
  refreshAll(project.id);
  redirect(`/admin/invoices/${inv.id}`);
}

export async function voidInvoice(fd: FormData) {
  const me = await requireManager();
  const inv = await invoices.get(s(fd, "invoice_id", 60));
  if (!inv) return;
  const confirmed = await payments.find({ invoice_id: inv.id, status: "success" });
  if (confirmed.length) return; // never void an invoice that has money against it
  if ((await payments.find({ invoice_id: inv.id, status: "claimed" })).length) return; // check the client's notice first
  const moved = await invoices.updateWhere({ id: inv.id, status: "unpaid" }, { status: "void", updated_at: new Date().toISOString() });
  if (!moved) return;
  await logEvent(inv.project_id, me.name, `Invoice ${inv.reference} voided`);
  refreshAll(inv.project_id);
  revalidatePath(`/admin/invoices/${inv.id}`);
}

/* ───────────────────────── Payments ───────────────────────── */

async function newPayment(inv: Invoice, method: PaymentMethod, amount: number, extra: Partial<Payment> = {}) {
  const now = new Date().toISOString();
  return payments.insert({
    id: randomUUID(),
    invoice_id: inv.id,
    project_id: inv.project_id,
    client_id: inv.client_id,
    amount,
    method,
    status: "claimed",
    provider_reference: null,
    receipt_number: null,
    payer_note: "",
    paid_on: null,
    admin_note: "",
    verified_by: null,
    verified_at: null,
    created_at: now,
    updated_at: now,
    ...extra,
  });
}

/** Client: start a Paystack checkout for what's outstanding on the invoice. */
export async function startPaystack(fd: FormData) {
  const me = await requireUser(["client"]);
  const inv = await invoiceFor(me, s(fd, "invoice_id", 60));
  if (!inv) redirect("/portal");
  const due = outstanding(inv);
  if (due <= 0 || !paystackEnabled()) redirect(`/portal/invoices/${inv.id}`);

  const reference = `${inv.reference}-${randomBytes(4).toString("hex").toUpperCase()}`;
  const payment = await newPayment(inv, "paystack", due, { status: "pending", provider_reference: reference });
  let url: string;
  try {
    const client = await users.get(me.id);
    const tx = await initializeTransaction({
      email: client?.email ?? me.email,
      amount: due,
      reference,
      callbackUrl: `${await siteUrl()}/portal/payments/callback`,
      metadata: { invoice: inv.reference, invoice_id: inv.id, payment_id: payment.id, project_id: inv.project_id },
    });
    url = tx.authorization_url;
  } catch (error) {
    console.error("[mg] paystack init failed", error);
    await payments.update(payment.id, { status: "failed", admin_note: "Could not start checkout", updated_at: new Date().toISOString() });
    redirect(`/portal/invoices/${inv.id}?payment=init_error`);
  }
  await logEvent(inv.project_id, me.name, `Paystack checkout started for ${inv.reference}: ${naira(due)}`);
  redirect(url);
}

/** Client: "I have sent the payment" — a notification ONLY. It never marks anything paid. */
export async function notifyTransfer(_prev: BillingState, fd: FormData): Promise<BillingState> {
  const me = await requireUser(["client"]);
  const inv = await invoiceFor(me, s(fd, "invoice_id", 60));
  if (!inv) return { error: "Invoice not found." };
  const due = outstanding(inv);
  if (due <= 0) return { error: "This invoice has nothing left to pay." };
  const amount = parseNaira(s(fd, "amount", 20));
  if (!amount || Number.isNaN(amount)) return { error: "Please enter the amount you sent." };
  if (amount > due) return { error: `That's more than the ${naira(due)} outstanding.` };
  const paidOn = dateOrNull(s(fd, "paid_on", 10)) ?? today();
  const note = s(fd, "payer_note", 300);
  const open = await payments.find({ invoice_id: inv.id, status: "claimed" });
  if (open.length >= 3) return { error: "We already have payment notices waiting to be checked. We'll confirm them shortly." };

  await newPayment(inv, "bank_transfer", amount, { paid_on: paidOn, payer_note: note });
  await logEvent(inv.project_id, me.name, `Client reported a bank transfer of ${naira(amount)} for ${inv.reference}`);
  await postUpdate(
    { id: inv.project_id },
    me,
    `🏦 I have sent ${naira(amount)} by bank transfer for invoice ${inv.reference} (on ${paidOn}${note ? `, ${note}` : ""}). Please confirm when received.`,
  );
  refreshAll(inv.project_id);
  revalidatePath(`/portal/invoices/${inv.id}`);
  return { ok: "Thanks! We've let the team know. Your invoice will update once the payment has been confirmed." };
}

/** Admin: confirm a client's transfer notice after checking the bank account. */
export async function verifyClaim(fd: FormData) {
  const me = await requireManager();
  const p = await payments.get(s(fd, "payment_id", 60));
  if (!p || p.status !== "claimed") return;
  const received = parseNaira(s(fd, "amount", 20));
  if (!received || Number.isNaN(received)) return;
  await confirmPayment(p, "claimed", { amount: received, verified_by: me.name, admin_note: s(fd, "admin_note", 300) }, { name: me.name, user: me });
  refreshAll(p.project_id);
  revalidatePath(`/admin/invoices/${p.invoice_id}`);
}

export async function rejectClaim(fd: FormData) {
  const me = await requireManager();
  const p = await payments.get(s(fd, "payment_id", 60));
  if (!p) return;
  const reason = s(fd, "reason", 300) || "We couldn't find this transfer in our account yet.";
  const moved = await payments.updateWhere(
    { id: p.id, status: "claimed" },
    { status: "rejected", admin_note: reason, verified_by: me.name, verified_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  );
  if (!moved) return;
  const inv = await invoices.get(p.invoice_id);
  await logEvent(p.project_id, me.name, `Payment notice of ${naira(p.amount)} for ${inv?.reference} marked not received`);
  await postUpdate({ id: p.project_id }, me, `We couldn't confirm your transfer of ${naira(p.amount)} for invoice ${inv?.reference}: ${reason} Please reply here with your payment details.`);
  refreshAll(p.project_id);
  revalidatePath(`/admin/invoices/${p.invoice_id}`);
}

/** Admin: record money received outside the platform (transfer, cash, POS). */
export async function recordPayment(_prev: BillingState, fd: FormData): Promise<BillingState> {
  const me = await requireManager();
  const inv = await invoices.get(s(fd, "invoice_id", 60));
  if (!inv || inv.status === "void") return { error: "Invoice not found." };
  const due = outstanding(inv);
  const amount = parseNaira(s(fd, "amount", 20));
  if (!amount || Number.isNaN(amount)) return { error: "Enter the amount received." };
  if (amount > due) return { error: `That's more than the ${naira(due)} outstanding.` };
  const methods = ["bank_transfer", "cash", "pos", "other"] as const;
  const method = methods.find((m) => m === s(fd, "method", 20)) ?? "bank_transfer";
  const p = await newPayment(inv, method, amount, { paid_on: dateOrNull(s(fd, "paid_on", 10)) ?? today(), payer_note: "Recorded by the agency" });
  await confirmPayment(p, "claimed", { verified_by: me.name, admin_note: s(fd, "admin_note", 300) }, { name: me.name, user: me });
  refreshAll(inv.project_id);
  revalidatePath(`/admin/invoices/${inv.id}`);
  return { ok: `${naira(amount)} recorded.` };
}

