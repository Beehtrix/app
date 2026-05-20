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
