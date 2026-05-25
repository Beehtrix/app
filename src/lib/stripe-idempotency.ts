/**
 * Single convention for Stripe idempotency keys across the codebase.
 *
 * Format: `<scope>-<id>[-<step>]`
 *
 * Use `step` to disambiguate multi-call sequences sharing a scope+id —
 * e.g. the self-billed-invoice flow keys each Stripe call as
 * `payout-<id>-buyer-customer`, `payout-<id>-invoice-item`, etc.
 */
export function stripeIdempotencyKey(
  scope: string,
  id: string,
  opts: { step?: string } = {},
): string {
  const parts = [scope, id];
  if (opts.step) parts.push(opts.step);
  return parts.join("-");
}
