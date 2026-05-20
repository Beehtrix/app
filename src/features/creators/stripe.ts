import { logger } from "@/lib/logger";
import { stripe } from "@/lib/stripe";
import { buildCreatorAccountCreateParams } from "./stripe-account-params";

export const createStripeAccount = async ({
  country,
  email,
  organizationId,
  organizationName,
}: {
  country: string;
  email: string;
  organizationId: string;
  organizationName: string;
}) => {
  return stripe.v2.core.accounts.create(
    buildCreatorAccountCreateParams({
      country,
      email,
      organizationId,
      organizationName,
    }),
  );
};

// v2 retrieve returns a minimal account by default; we need configurations
// (capability statuses) and requirements (outstanding user actions) to derive
// verification and denormalize identity.
const ACCOUNT_INCLUDE = [
  "identity",
  "requirements",
  "configuration.merchant",
  "configuration.recipient",
  "defaults",
] as const;

export const getStripeAccount = async (stripeAccountId: string) => {
  return stripe.v2.core.accounts.retrieve(stripeAccountId, {
    include: [...ACCOUNT_INCLUDE],
  });
};

export type StripeAccountStatus = {
  isDetailsSubmitted: boolean;
  isRecipientActive: boolean;
  isMerchantActive: boolean;
  currentlyDue: (string | null | undefined)[];
};

/**
 * `isRecipientActive` / `isMerchantActive` check capability `status === "active"`,
 * NOT whether the configuration is attached (`applied_configurations` contains
 * the name even when capabilities are still pending verification. See #103).
 */
export async function getStripeAccountStatus(
  stripeAccountId: string,
): Promise<StripeAccountStatus> {
  try {
    const account = await getStripeAccount(stripeAccountId);

    // `null` = no pending deadline. `eventually_due` = only future-deadline
    // items remain. Anything else (`currently_due`, `past_due`) blocks the user.
    const deadlineStatus =
      account.requirements?.summary?.minimum_deadline?.status ?? null;
    const isDetailsSubmitted =
      deadlineStatus === null || deadlineStatus === "eventually_due";

    const currentlyDue =
      account.requirements?.entries
        ?.filter((e) => e.awaiting_action_from === "user")
        .map((e) => e.description) || [];

    const cardPaymentsStatus =
      account.configuration?.merchant?.capabilities?.card_payments?.status;
    const stripeTransfersStatus =
      account.configuration?.recipient?.capabilities?.stripe_balance
        ?.stripe_transfers?.status;

    return {
      isDetailsSubmitted,
      isRecipientActive: stripeTransfersStatus === "active",
      isMerchantActive: cardPaymentsStatus === "active",
      currentlyDue,
    };
  } catch (error) {
    logger.error({ error, stripeAccountId }, "Failed to fetch Stripe account");
    throw new Error("Failed to fetch account status");
  }
}
