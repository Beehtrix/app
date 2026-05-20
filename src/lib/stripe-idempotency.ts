/**
 * Single convention for Stripe idempotency keys across the codebase.
 *
 * Format: `<scope>-<id>[-a<attempt>][-<step>]`
 *
 * Use `attempt` only for operations that need to escape Stripe's 24h
 * idempotency cache on retry (e.g. self-billed-invoice issuance, where bumping
 * the counter on the Payout row produces a fresh key for the retry). Use
 * `step` to disambiguate multi-call sequences sharing a scope+id.
 */
export function stripeIdempotencyKey(
  scope: string,
  id: string,
  opts: { attempt?: number; step?: string } = {},
): string {
  const parts = [scope, id];
  if (opts.attempt !== undefined) parts.push(`a${opts.attempt}`);
  if (opts.step) parts.push(opts.step);
  return parts.join("-");
}
