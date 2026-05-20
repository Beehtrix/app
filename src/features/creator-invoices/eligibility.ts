export type SelfBilledEligibility =
  | { eligible: true }
  | { eligible: false; reason: string };

export type EligibilityCreator = {
  stripeAccountId?: string | null;
  selfBillingAgreedAt?: Date | null;
  taxCountry?: string | null;
};

export function isCreatorEligibleForSelfBilling(
  creator: EligibilityCreator,
): SelfBilledEligibility {
  if (!creator.stripeAccountId) {
    return {
      eligible: false,
      reason: "Creator has no Stripe Connect account",
    };
  }
  if (!creator.selfBillingAgreedAt) {
    return {
      eligible: false,
      reason: "Creator has not agreed to self-billing",
    };
  }
  if (!creator.taxCountry) {
    return {
      eligible: false,
      reason: "Creator has not provided a tax country",
    };
  }
  return { eligible: true };
}
