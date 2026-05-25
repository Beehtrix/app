import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";

export async function createBuyerInvoiceItem({
  stripeAccountId,
  customerId,
  amountCents,
  currency,
  description,
  idempotencyKey,
}: {
  stripeAccountId: string;
  customerId: string;
  amountCents: number;
  currency: string;
  description: string;
  idempotencyKey: string;
}): Promise<void> {
  await stripe.invoiceItems.create(
    {
      customer: customerId,
      currency,
      amount: amountCents,
      description,
    },
    {
      stripeAccount: stripeAccountId,
      idempotencyKey,
    },
  );
}

export async function createDraftSelfBilledInvoice({
  stripeAccountId,
  customerId,
  currency,
  footer,
  metadata,
  idempotencyKey,
}: {
  stripeAccountId: string;
  customerId: string;
  currency: string;
  footer: string;
  metadata: Record<string, string>;
  idempotencyKey: string;
}): Promise<Stripe.Invoice> {
  // `on_behalf_of` is intentionally omitted: the Stripe-Account header already
  // identifies the connected account as issuer (re-confirmed by `issuer: { type: "self" }`).
  // Setting `on_behalf_of` to the same account makes Stripe reject the request with
  // "The 'on_behalf_of' param cannot be set to your own account."
  return await stripe.invoices.create(
    {
      customer: customerId,
      currency,
      collection_method: "send_invoice",
      days_until_due: 30,
      auto_advance: false,
      // In recent API versions the default is `exclude` for standalone
      // (non-subscription) invoices. Without this flag, our pre-created
      // invoice items are never pulled in and the invoice finalizes at
      // €0 (then auto-marks `paid` because of the zero amount).
      pending_invoice_items_behavior: "include",
      footer,
      issuer: { type: "self" },
      metadata,
    },
    {
      stripeAccount: stripeAccountId,
      idempotencyKey,
    },
  );
}

export async function finalizeSelfBilledInvoice({
  stripeAccountId,
  invoiceId,
  idempotencyKey,
}: {
  stripeAccountId: string;
  invoiceId: string;
  idempotencyKey: string;
}): Promise<Stripe.Invoice> {
  return await stripe.invoices.finalizeInvoice(
    invoiceId,
    {},
    {
      stripeAccount: stripeAccountId,
      idempotencyKey,
    },
  );
}

export async function paySelfBilledInvoiceOutOfBand({
  stripeAccountId,
  invoiceId,
  idempotencyKey,
}: {
  stripeAccountId: string;
  invoiceId: string;
  idempotencyKey: string;
}): Promise<Stripe.Invoice> {
  return await stripe.invoices.pay(
    invoiceId,
    { paid_out_of_band: true },
    {
      stripeAccount: stripeAccountId,
      idempotencyKey,
    },
  );
}
