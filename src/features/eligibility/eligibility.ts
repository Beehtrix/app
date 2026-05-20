/**
 * Shared eligibility rules. UI gates call these pure functions; server
 * actions enforce the same invariants so the UI never offers something
 * the server would reject. `Creator.stripeVerified` is a cached
 * projection kept current by the Connect account webhook, so checks
 * avoid a live Stripe round-trip.
 */

export function verifiedCreatorsOnly<T extends { stripeVerified: boolean }>(
  creators: T[],
): T[] {
  return creators.filter((c) => c.stripeVerified);
}

const INVOICEABLE_CAMPAIGN_STATUSES = new Set(["active", "completed"]);

export function invoiceableCampaigns<T extends { status: string }>(
  campaigns: T[],
): T[] {
  return campaigns.filter((c) => INVOICEABLE_CAMPAIGN_STATUSES.has(c.status));
}

export type ReleasablePayoutGateInput = {
  payout: { stripeTransferId: string | null };
  invoice: { stripeInvoiceStatus: string | null } | null;
  campaign: { status: string };
  lineItem: { amount: number } | null;
};

export type EligibilityVerdict =
  | { allowed: true }
  | { allowed: false; reason: string };

/**
 * Mirrors server-side gates in `releasePayoutCore`. Order matches the
 * server so the first failing gate surfaces the most actionable tooltip.
 * Verified-creator and self-billing gates require live Stripe state and
 * are only enforced server-side.
 */
export function releasablePayoutGate(
  input: ReleasablePayoutGateInput,
): EligibilityVerdict {
  if (input.payout.stripeTransferId) {
    return { allowed: false, reason: "Payout already released" };
  }
  if (input.campaign.status !== "completed") {
    return {
      allowed: false,
      reason: "Mark the campaign as completed before releasing payouts",
    };
  }
  const invoicePaid = input.invoice?.stripeInvoiceStatus === "paid";
  if (!invoicePaid) {
    return { allowed: false, reason: "Invoice must be paid first" };
  }
  const amount = input.lineItem?.amount ?? 0;
  if (amount <= 0) {
    return { allowed: false, reason: "Payout amount must be greater than 0" };
  }
  return { allowed: true };
}

/** A creator must have at least one channel (enforced by create-creator). */
export function canDeleteChannel(channelCount: number): EligibilityVerdict {
  if (channelCount <= 1) {
    return {
      allowed: false,
      reason: "A creator must have at least one channel",
    };
  }
  return { allowed: true };
}
