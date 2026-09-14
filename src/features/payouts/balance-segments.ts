import { formatCurrency } from "@/lib/format";

export type CurrencySegments = {
  currency: string;
  availableCents: number;
  readyCents: number;
  freeCents: number;
  pendingCents: number;
  totalCents: number;
  shortfallCents: number;
};

/**
 * Splits one currency's Stripe balance into the three amounts the home page
 * chart stacks per currency: what's promised to creators (`ready`), what's left over
 * (`free`) and what Stripe hasn't settled yet (`pending`). `ready` can exceed
 * `available` since a payout is releasable before the platform balance can
 * cover it (see releasablePayoutGate); `free` floors at zero and the gap
 * becomes `shortfallCents` instead of going negative.
 */
export function computeCurrencySegments({
  currency,
  availableCents,
  pendingCents,
  readyCents,
}: {
  currency: string;
  availableCents: number;
  pendingCents: number;
  readyCents: number;
}): CurrencySegments {
  const freeCents = Math.max(availableCents - readyCents, 0);
  const shortfallCents = Math.max(readyCents - availableCents, 0);
  return {
    currency,
    availableCents,
    readyCents,
    freeCents,
    pendingCents,
    totalCents: availableCents + pendingCents,
    shortfallCents,
  };
}

export type BalanceSegment = {
  amountLabel: string;
  /** Major units of the row's currency, what the chart stacks. */
  amount: number;
};

export type BalanceRow = {
  currency: string;
  ready: BalanceSegment;
  short: BalanceSegment;
  free: BalanceSegment;
  pending: BalanceSegment;
  totalLabel: string;
  shortfallLabel: string | null;
};

/**
 * One row per currency with a nonzero segment, sorted by currency code. Feed
 * it the platform balance (available/pending, from one Stripe call) and the
 * releasable-payout totals the home queue already computes.
 */
export function buildBalanceRows({
  availableByCurrency,
  pendingByCurrency,
  readyByCurrency,
}: {
  availableByCurrency: Record<string, number>;
  pendingByCurrency: Record<string, number>;
  readyByCurrency: Record<string, number>;
}): BalanceRow[] {
  const currencies = new Set(
    [
      ...Object.keys(availableByCurrency),
      ...Object.keys(pendingByCurrency),
      ...Object.keys(readyByCurrency),
    ].map((currency) => currency.toUpperCase()),
  );

  return [...currencies]
    .sort()
    .map((currency) =>
      computeCurrencySegments({
        currency,
        availableCents: availableByCurrency[currency] ?? 0,
        pendingCents: pendingByCurrency[currency] ?? 0,
        readyCents: readyByCurrency[currency] ?? 0,
      }),
    )
    .filter(
      (segments) => segments.totalCents > 0 || segments.shortfallCents > 0,
    )
    .map(toBalanceRow);
}

function toBalanceRow(segments: CurrencySegments): BalanceRow {
  const segment = (cents: number): BalanceSegment => ({
    amountLabel: formatCurrency(cents, segments.currency),
    amount: cents / 100,
  });

  return {
    currency: segments.currency,
    ready: segment(segments.readyCents - segments.shortfallCents),
    short: segment(segments.shortfallCents),
    free: segment(segments.freeCents),
    pending: segment(segments.pendingCents),
    totalLabel: formatCurrency(segments.totalCents, segments.currency),
    shortfallLabel:
      segments.shortfallCents > 0
        ? `${formatCurrency(segments.shortfallCents, segments.currency)} short`
        : null,
  };
}
