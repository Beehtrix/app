import type Stripe from "stripe";
import { releaseAutoPayoutsForCampaign } from "@/features/payouts/release-payout";
import { logger } from "@/lib/logger";
import { getInvoiceByStripeId, updateInvoiceStripeFields } from "./db";
import { extractStripeInvoiceFields } from "./stripe";

/**
 * Handle Stripe `invoice.paid`. Auto-mode payouts go through the shared release
 * core; if the campaign isn't yet `completed`, they defer until the completion sweep.
 */
export async function handleInvoicePaid(stripeInvoice: Stripe.Invoice) {
  const invoice = await getInvoiceByStripeId(stripeInvoice.id);
  if (!invoice) {
    logger.warn(
      { stripeInvoiceId: stripeInvoice.id },
      "Received invoice.paid for unknown invoice",
    );
    return;
  }

  await updateInvoiceStripeFields(
    invoice.id,
    extractStripeInvoiceFields(stripeInvoice),
  );

  logger.info(
    { invoiceId: invoice.id, campaignId: invoice.campaignId },
    "Invoice paid, checking for automatic payouts",
  );

  await releaseAutoPayoutsForCampaign(invoice.campaignId);
}
