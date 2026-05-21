// See docs/features/payouts.md § Settlement math
import type Stripe from "stripe";
import { logger } from "@/lib/logger";
import { db } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

/**
 * Brand-side settlement: everything we need to know *before* creating the
 * Stripe Transfer. Resolves the per-payout EUR amount, the brand→EUR FX rate,
 * and whether we can pin the Transfer to a card charge via `source_transaction`.
 *
 * For EUR-brand invoices: no BalanceTransaction lookup; eurReceived == brand total.
 * For non-EUR brand invoices: reads the brand-side BalanceTransaction.
 *
 * Returns a tagged union so the orchestrator can map deferred/ineligible
 * states to its own `ReleasePayoutResult` shape without re-implementing the
 * decision tree.
 */
export type BrandSideSettlement =
  | {
      kind: "resolved";
      eurAmountCents: number;
      brandToEurFxRate: number;
      sourceTransactionId: string | null;
    }
  | { kind: "deferred"; reason: string }
  | { kind: "ineligible"; reason: string };

export async function resolveBrandSideSettlement({
  payoutId,
  campaignId,
  brandCurrency,
  lineItemBrandAmountCents,
}: {
  payoutId: string;
  campaignId: string;
  brandCurrency: string;
  lineItemBrandAmountCents: number;
}): Promise<BrandSideSettlement> {
  const brandInvoice = await db.invoice.findFirst({
    where: { campaignId },
    orderBy: { createdAt: "desc" },
  });
  if (!brandInvoice?.stripeInvoiceId) {
    return {
      kind: "deferred",
      reason: "Brand-side Stripe invoice not yet available",
    };
  }

  // Must match the brand-side Stripe invoice composition in
  // `src/features/campaigns/activate.ts` (lineItems + platformFeeAmount).
  // Using only the line-item sum as the denominator would attribute the
  // platform-fee portion of the EUR received to creators.
  const [lineItemTotalAgg, campaign] = await Promise.all([
    db.campaignLineItem.aggregate({
      where: { campaignId },
      _sum: { amount: true },
    }),
    db.campaign.findUnique({
      where: { id: campaignId },
      select: { platformFeeAmount: true },
    }),
  ]);
  const lineItemTotal = lineItemTotalAgg._sum.amount ?? 0;
  const platformFeeAmount = campaign?.platformFeeAmount ?? 0;
  const brandInvoiceTotal = lineItemTotal + platformFeeAmount;

  if (brandInvoiceTotal <= 0) {
    return {
      kind: "ineligible",
      reason: "Campaign has no positive brand-invoice total",
    };
  }

  let eurReceivedCents: number;
  let brandToEurFxRate: number;
  if (brandCurrency.toUpperCase() === "EUR") {
    eurReceivedCents = brandInvoiceTotal;
    brandToEurFxRate = 1;
  } else {
    let settlement: Awaited<ReturnType<typeof readBrandInvoiceEurSettlement>>;
    try {
      settlement = await readBrandInvoiceEurSettlement(
        brandInvoice.stripeInvoiceId,
      );
    } catch (error) {
      logger.error(
        { error, payoutId, stripeInvoiceId: brandInvoice.stripeInvoiceId },
        "Failed to read brand-invoice EUR settlement",
      );
      return {
        kind: "deferred",
        reason: "Could not read brand-invoice settlement from Stripe",
      };
    }
    if (!settlement) {
      return {
        kind: "deferred",
        reason:
          "Brand-invoice charge has not settled yet. Retry once the BalanceTransaction is available",
      };
    }
    eurReceivedCents = settlement.eurReceivedCents;
    brandToEurFxRate = settlement.exchangeRate;
  }

  const eurAmountCents = proportionalEurSplit({
    eurReceivedCents,
    brandInvoiceTotalCents: brandInvoiceTotal,
    lineItemBrandAmountCents,
  });

  // `source_transaction` only when the brand-side invoice was charged to a card;
  // ACH/SEPA settle later via webhook, so we defer pinning the Transfer to a charge.
  let sourceTransactionId: string | null = null;
  try {
    const charge = await readInvoiceCharge(brandInvoice.stripeInvoiceId);
    if (charge && isCardPayment(charge)) {
      sourceTransactionId = charge.id;
    }
  } catch (error) {
    logger.warn(
      { error, payoutId, stripeInvoiceId: brandInvoice.stripeInvoiceId },
      "Could not resolve brand-invoice charge; releasing without source_transaction",
    );
  }

  return {
    kind: "resolved",
    eurAmountCents,
    brandToEurFxRate,
    sourceTransactionId,
  };
}

/**
 * Reads what Stripe credited on the creator's connected account post-FX.
 * Requires the Transfer to have been created with `expand: ['destination_payment']`.
 * BalanceTransaction is fetched with `stripeAccount` because it lives on the destination account.
 */
export async function readCreatorSettlement({
  transfer,
  stripeAccountId,
}: {
  transfer: Stripe.Transfer;
  stripeAccountId: string;
}): Promise<{
  creatorAmountCents: number;
  creatorCurrency: string;
  exchangeRate: number;
}> {
  const dest = transfer.destination_payment;
  if (!dest || typeof dest === "string") {
    throw new Error(
      `Transfer ${transfer.id} is missing an expanded destination_payment`,
    );
  }
  const creatorCurrency = dest.currency;
  const creatorAmountCents = dest.amount;

  // `exchange_rate` is null when no conversion happened (EUR-account creators).
  const btRef = (
    dest as unknown as {
      balance_transaction?: Stripe.BalanceTransaction | string | null;
    }
  ).balance_transaction;
  let exchangeRate = 1;
  if (typeof btRef === "string") {
    const bt = await stripe.balanceTransactions.retrieve(btRef, undefined, {
      stripeAccount: stripeAccountId,
    });
    exchangeRate = bt.exchange_rate ?? 1;
  } else if (btRef) {
    exchangeRate = btRef.exchange_rate ?? 1;
  }

  return {
    creatorAmountCents,
    creatorCurrency,
    exchangeRate,
  };
}

/**
 * Per-line-item EUR cents = round(eurReceived * lineItemBrandAmount / brandInvoiceTotal).
 * Rounding drift across lines is absorbed by the realised EUR margin retained on the platform;
 * per-line splits sum to at most brandInvoiceTotal.
 */
export function proportionalEurSplit({
  eurReceivedCents,
  brandInvoiceTotalCents,
  lineItemBrandAmountCents,
}: {
  eurReceivedCents: number;
  brandInvoiceTotalCents: number;
  lineItemBrandAmountCents: number;
}): number {
  if (
    !Number.isFinite(eurReceivedCents) ||
    !Number.isFinite(brandInvoiceTotalCents) ||
    !Number.isFinite(lineItemBrandAmountCents)
  ) {
    throw new Error("proportionalEurSplit: non-finite input");
  }
  if (brandInvoiceTotalCents <= 0) {
    throw new Error(
      `proportionalEurSplit: brandInvoiceTotalCents must be > 0, got ${brandInvoiceTotalCents}`,
    );
  }
  if (lineItemBrandAmountCents < 0 || eurReceivedCents < 0) {
    throw new Error("proportionalEurSplit: negative amount");
  }
  return Math.round(
    (eurReceivedCents * lineItemBrandAmountCents) / brandInvoiceTotalCents,
  );
}

function isCardPayment(charge: Stripe.Charge | null | undefined): boolean {
  if (!charge) return false;
  const type = charge.payment_method_details?.type;
  return type === "card" || type === "card_present";
}

async function readInvoiceCharge(
  stripeInvoiceId: string,
): Promise<Stripe.Charge | null> {
  // The 2025-03-31.basil API removed `invoice.charge` / `invoice.payment_intent`
  // in favour of `invoice.payments` (an InvoicePayment list). The charge id is
  // reached via the InvoicePayment's PaymentIntent.latest_charge, or directly
  // via InvoicePayment.payment.charge for legacy non-PI payments.
  const invoice = await stripe.invoices.retrieve(stripeInvoiceId, {
    expand: ["payments.data.payment.payment_intent"],
  });
  const chargeId = extractLatestChargeId(invoice.payments);
  if (!chargeId) return null;
  return await stripe.charges.retrieve(chargeId, {
    expand: ["balance_transaction", "payment_method_details"],
  });
}

function extractLatestChargeId(
  payments: Stripe.ApiList<Stripe.InvoicePayment> | undefined,
): string | null {
  const entries = payments?.data ?? [];
  if (entries.length === 0) return null;
  const preferred =
    entries.find((e) => e.is_default && e.status !== "canceled") ??
    entries.find((e) => e.status !== "canceled") ??
    entries[0];
  const p = preferred.payment;
  const charge = p.charge;
  if (charge) return typeof charge === "string" ? charge : charge.id;
  const pi = p.payment_intent;
  if (!pi || typeof pi === "string") return null;
  const latest = pi.latest_charge;
  if (!latest) return null;
  return typeof latest === "string" ? latest : latest.id;
}

async function readBrandInvoiceEurSettlement(
  stripeInvoiceId: string,
): Promise<{ eurReceivedCents: number; exchangeRate: number } | null> {
  const charge = await readInvoiceCharge(stripeInvoiceId);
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
