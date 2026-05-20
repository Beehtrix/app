import { logger } from "@/lib/logger";
import { getStripeAccount } from "./stripe";
import { deriveStripeVerified } from "./stripe-verified";

/**
 * Domain-level view of a creator's Stripe Connect account: the raw capability
 * and requirements state plus the derived `isVerified` flag (both
 * `merchant.card_payments` and `recipient.stripe_balance.stripe_transfers`
 * capabilities `active`, no outstanding user-action requirements).
 */
export type CreatorStripeAccount = {
  isDetailsSubmitted: boolean;
  isRecipientActive: boolean;
  isMerchantActive: boolean;
  currentlyDue: (string | null | undefined)[];
  isVerified: boolean;
};

type V2Account = Awaited<ReturnType<typeof getStripeAccount>>;

export function deriveCreatorStripeAccount(
  account: V2Account,
): CreatorStripeAccount {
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

  // Capability `status === "active"` is the only verified signal; configuration
  // attachment (`applied_configurations`) is not enough — capability stays
  // `pending` until verification clears (see #103).
  const isMerchantActive =
    account.configuration?.merchant?.capabilities?.card_payments?.status ===
    "active";
  const isRecipientActive =
    account.configuration?.recipient?.capabilities?.stripe_balance
      ?.stripe_transfers?.status === "active";

  return {
    isDetailsSubmitted,
    isMerchantActive,
    isRecipientActive,
    currentlyDue,
    isVerified: deriveStripeVerified({
      isMerchantActive,
      isRecipientActive,
      currentlyDue,
    }),
  };
}

export async function getCreatorStripeAccount(
  stripeAccountId: string,
): Promise<CreatorStripeAccount> {
  try {
    const account = await getStripeAccount(stripeAccountId);
    return deriveCreatorStripeAccount(account);
  } catch (error) {
    logger.error({ error, stripeAccountId }, "Failed to fetch Stripe account");
    throw new Error("Failed to fetch account status");
  }
}
