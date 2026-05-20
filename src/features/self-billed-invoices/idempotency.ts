/**
 * Builds the Stripe idempotency key for a single step of issuing a self-billed invoice.
 *
 * Stripe caches request results (including 4xx errors) per idempotency key for ~24 hours,
 * so a naive retry replays the cached failure. We escape the cache by suffixing the attempt
 * counter onto the key — the first issuance is `a0`, the next retry `a1`, and so on. The
 * Payout row owns the counter (`selfBillingAttempt`), so it survives crashes.
 *
 * See docs/features/self-billed-invoices.md § Idempotency.
 */
export function idempotencyKey(
  payoutId: string,
  attempt: number,
  step: string,
): string {
  return `payout_${payoutId}_a${attempt}_${step}`;
}
