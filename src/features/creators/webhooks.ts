import { logger } from "@/lib/logger";
import { db } from "@/lib/prisma";
import { getCreatorByStripeAccountId } from "./db";
import { getStripeAccount } from "./stripe";
import { deriveCreatorStripeAccount } from "./stripe-account";

export async function handleAccountUpdated(stripeAccountId: string) {
  const creator = await getCreatorByStripeAccountId(stripeAccountId);

  if (!creator) {
    logger.warn(
      { stripeAccountId },
      "Received Stripe account event for unknown creator",
    );
    return;
  }

  const fullAccount = await getStripeAccount(stripeAccountId);
  const { isVerified } = deriveCreatorStripeAccount(fullAccount);
  const stripeCurrency = fullAccount.defaults?.currency?.toUpperCase();

  // Stripe never returns the raw tax_id through the API (only existence/type),
  // so we denormalize taxIdType and taxCountry only. Individuals without a tax
  // ID leave these fields null.
  const identity = fullAccount.identity;
  const taxCountry = identity?.country?.toUpperCase() ?? null;
  const businessIdNumberType =
    identity?.business_details?.id_numbers?.[0]?.type ?? null;
  const individualIdNumberType =
    identity?.individual?.id_numbers?.[0]?.type ?? null;
  const taxIdType = businessIdNumberType ?? individualIdNumberType ?? null;

  await db.creator.update({
    where: { id: creator.id },
    data: {
      stripeVerified: isVerified,
      ...(stripeCurrency ? { currency: stripeCurrency } : {}),
      taxIdType,
      taxCountry,
    },
  });

  logger.info(
    {
      creatorId: creator.id,
      organizationId: creator.organizationId,
      stripeAccountId,
      stripeVerified: isVerified,
      currency: stripeCurrency,
      taxIdType,
      taxCountry,
    },
    "Updated creator from Stripe account event",
  );
}
