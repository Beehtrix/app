import { logger } from "@/lib/logger";
import { stripe } from "@/lib/stripe";
import type Stripe from "stripe";

export async function createStripeTransfer({
  eurAmountCents,
  stripeAccountId,
  campaignId,
  payoutId,
  sourceTransactionId,
  idempotencyKey,
}: {
  eurAmountCents: number;
  stripeAccountId: string;
  campaignId: string;
  payoutId: string;
  /** Only set for card payments. */
  sourceTransactionId?: string | null;
  idempotencyKey: string;
}): Promise<Stripe.Transfer> {
  const params: Stripe.TransferCreateParams = {
    amount: eurAmountCents,
    currency: "eur",
    destination: stripeAccountId,
    expand: ["destination_payment"],
    metadata: {
      campaign_id: campaignId,
      payout_id: payoutId,
    },
  };
  if (sourceTransactionId) {
    params.source_transaction = sourceTransactionId;
  }

  return await stripe.transfers.create(params, { idempotencyKey });
}

/**
 * Tag the platform-side Transfer with the self-billed invoice it corresponds to,
 * so accounting can reconcile each Transfer to the creator-side invoice.
 * Stripe merges metadata by key, so existing keys (campaign_id, payout_id) are preserved.
 */
export async function tagTransferWithSelfBilledInvoice({
  transferId,
  stripeInvoiceId,
  stripeAccountId,
}: {
  transferId: string;
  stripeInvoiceId: string;
  stripeAccountId: string;
}): Promise<void> {
  await stripe.transfers.update(transferId, {
    metadata: {
      self_billed_invoice_id: stripeInvoiceId,
      self_billed_invoice_account: stripeAccountId,
    },
  });
}

export async function getStripeTransfer(stripeTransferId: string) {
  try {
    return await stripe.transfers.retrieve(stripeTransferId);
  } catch (error) {
    logger.error(
      { error, stripeTransferId },
      "Failed to retrieve Stripe transfer",
    );
    throw new Error("Failed to retrieve transfer from Stripe");
  }
}

export function extractStripeTransferFields(transfer: Stripe.Transfer) {
  return {
    stripeTransferAmount: transfer.amount,
    stripeTransferCurrency: transfer.currency,
    stripeTransferCreatedAt: new Date(transfer.created * 1000),
  };
}

export function isCardPayment(
  charge: Stripe.Charge | null | undefined,
): boolean {
  if (!charge) return false;
  const type = charge.payment_method_details?.type;
  return type === "card" || type === "card_present";
}

export async function getInvoiceCharge(
  stripeInvoiceId: string,
): Promise<Stripe.Charge | null> {
  const invoice = await stripe.invoices.retrieve(stripeInvoiceId, {
    expand: ["charge.payment_method_details", "charge.balance_transaction"],
  });
  const charge = (
    invoice as unknown as { charge?: Stripe.Charge | string | null }
  ).charge;
  if (!charge) return null;
  if (typeof charge === "string") {
    return await stripe.charges.retrieve(charge, {
      expand: ["balance_transaction", "payment_method_details"],
    });
  }
  return charge;
}

export async function getBrandInvoiceEurSettlement(
  stripeInvoiceId: string,
): Promise<{ eurReceivedCents: number; exchangeRate: number } | null> {
  const charge = await getInvoiceCharge(stripeInvoiceId);
  if (!charge) return null;
  const bt = (
    charge as unknown as {
      balance_transaction?: Stripe.BalanceTransaction | string | null;
    }
  ).balance_transaction;
  let balanceTransaction: Stripe.BalanceTransaction | null = null;
  if (typeof bt === "string") {
    balanceTransaction = await stripe.balanceTransactions.retrieve(bt);
  } else if (bt) {
    balanceTransaction = bt;
  }
  if (!balanceTransaction) return null;
  if (balanceTransaction.currency !== "eur") {
    throw new Error(
      `Brand invoice BalanceTransaction settled in ${balanceTransaction.currency}, expected EUR`,
    );
  }
  return {
    eurReceivedCents: balanceTransaction.amount,
    exchangeRate: balanceTransaction.exchange_rate ?? 1,
  };
}
