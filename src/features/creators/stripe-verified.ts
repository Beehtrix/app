export type DeriveStripeVerifiedInput = {
  isMerchantActive: boolean;
  isRecipientActive: boolean;
  currentlyDue: readonly (string | null | undefined)[] | null | undefined;
};

/**
 * Single source of truth for "verified": both merchant.card_payments and
 * recipient.stripe_balance.stripe_transfers must have capability
 * `status === "active"` AND Stripe must have no outstanding user-action
 * requirements. A configuration being attached (`applied_configurations`) is
 * NOT enough; capability stays `pending` until verification clears.
 */
export function deriveStripeVerified(
  input: DeriveStripeVerifiedInput,
): boolean {
  if (!input.isMerchantActive || !input.isRecipientActive) return false;

  const due = input.currentlyDue ?? [];
  const hasPendingUserAction = due.some((d) => d != null && d !== "");
  return !hasPendingUserAction;
}
