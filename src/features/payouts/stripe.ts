import { logger } from "@/lib/logger";
import { stripe } from "@/lib/stripe";

export async function createStripeTransfer({
  amountCents,
  stripeAccountId,
  campaignId,
  idempotencyKey,
}: {
  amountCents: number;
  stripeAccountId: string;
  campaignId: string;
  idempotencyKey: string;
}) {
  return await stripe.transfers.create(
    {
      amount: amountCents,
      currency: "eur",
      destination: stripeAccountId,
      metadata: {
        campaignId,
      },
    },
    { idempotencyKey },
  );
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
