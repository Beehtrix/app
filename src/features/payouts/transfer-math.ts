/**
 * Distributes `platformFeeAmount` across payouts proportionally to line-item amounts.
 * Last payout absorbs the rounding residual so `sum(shares) === campaignPlatformFeeAmount` exactly.
 */
export function distributePlatformFeeAcrossPayouts({
  payoutLineItemAmounts,
  campaignPlatformFeeAmount,
}: {
  payoutLineItemAmounts: number[];
  campaignPlatformFeeAmount: number;
}): number[] {
  if (campaignPlatformFeeAmount <= 0 || payoutLineItemAmounts.length === 0) {
    return payoutLineItemAmounts.map(() => 0);
  }
  const total = payoutLineItemAmounts.reduce((s, n) => s + n, 0);
  if (total <= 0) {
    return payoutLineItemAmounts.map(() => 0);
  }
  const shares = payoutLineItemAmounts.map((amount) =>
    Math.round((amount / total) * campaignPlatformFeeAmount),
  );
  const drift = campaignPlatformFeeAmount - shares.reduce((s, n) => s + n, 0);
  if (drift !== 0 && shares.length > 0) {
    shares[shares.length - 1] += drift;
  }
  return shares;
}
