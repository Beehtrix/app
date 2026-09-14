import { describe, expect, it } from "vitest";
import { buildBalanceRows, computeCurrencySegments } from "./balance-segments";

describe("computeCurrencySegments", () => {
  it("splits available into free and ready when the balance covers it", () => {
    const segments = computeCurrencySegments({
      currency: "EUR",
      availableCents: 10_000,
      pendingCents: 500,
      readyCents: 4_000,
    });
    expect(segments).toEqual({
      currency: "EUR",
      availableCents: 10_000,
      readyCents: 4_000,
      freeCents: 6_000,
      pendingCents: 500,
      totalCents: 10_500,
      shortfallCents: 0,
    });
  });

  it("floors free at zero and reports the gap as a shortfall when ready exceeds available", () => {
    const segments = computeCurrencySegments({
      currency: "USD",
      availableCents: 3_000,
      pendingCents: 0,
      readyCents: 5_000,
    });
    expect(segments.freeCents).toBe(0);
    expect(segments.shortfallCents).toBe(2_000);
    expect(segments.totalCents).toBe(3_000);
  });

  it("keeps totalCents as the real balance (available + pending) even when short", () => {
    const segments = computeCurrencySegments({
      currency: "EUR",
      availableCents: 5_000,
      pendingCents: 0,
      readyCents: 8_000,
    });
    expect(segments.totalCents).toBe(5_000);
  });

  it("has no shortfall when ready exactly matches available", () => {
    const segments = computeCurrencySegments({
      currency: "EUR",
      availableCents: 5_000,
      pendingCents: 0,
      readyCents: 5_000,
    });
    expect(segments.freeCents).toBe(0);
    expect(segments.shortfallCents).toBe(0);
    expect(segments.totalCents).toBe(5_000);
  });

  it("is all zero when nothing is held, pending or releasable", () => {
    const segments = computeCurrencySegments({
      currency: "EUR",
      availableCents: 0,
      pendingCents: 0,
      readyCents: 0,
    });
    expect(segments.totalCents).toBe(0);
    expect(segments.shortfallCents).toBe(0);
  });

  it("counts pending on top of the available/ready split", () => {
    const segments = computeCurrencySegments({
      currency: "EUR",
      availableCents: 0,
      pendingCents: 1_500,
      readyCents: 0,
    });
    expect(segments.totalCents).toBe(1_500);
  });
});

describe("buildBalanceRows", () => {
  it("returns one row per currency held, pending or releasable, sorted by code", () => {
    const rows = buildBalanceRows({
      availableByCurrency: { USD: 10_000 },
      pendingByCurrency: { EUR: 200 },
      readyByCurrency: { GBP: 300 },
    });
    expect(rows.map((r) => r.currency)).toEqual(["EUR", "GBP", "USD"]);
  });

  it("omits a currency with every amount at zero", () => {
    const rows = buildBalanceRows({
      availableByCurrency: { EUR: 10_000, USD: 0 },
      pendingByCurrency: {},
      readyByCurrency: {},
    });
    expect(rows.map((r) => r.currency)).toEqual(["EUR"]);
  });

  it("exposes each segment in major units with a formatted total", () => {
    const rows = buildBalanceRows({
      availableByCurrency: { EUR: 8_000 },
      pendingByCurrency: { EUR: 2_000 },
      readyByCurrency: { EUR: 3_000 },
    });
    const [row] = rows;
    expect(row.ready.amount).toBe(30);
    expect(row.free.amount).toBe(50);
    expect(row.pending.amount).toBe(20);
    expect(row.totalLabel).toMatch(/100\.00$/);
  });

  it("labels each segment with a formatted amount", () => {
    const [row] = buildBalanceRows({
      availableByCurrency: { EUR: 8_000 },
      pendingByCurrency: {},
      readyByCurrency: { EUR: 3_000 },
    });
    expect(row.ready.amountLabel).toMatch(/30\.00$/);
    expect(row.free.amountLabel).toMatch(/50\.00$/);
  });

  it("splits the reserved amount into covered ready and short when available falls short", () => {
    const [row] = buildBalanceRows({
      availableByCurrency: { EUR: 5_000 },
      pendingByCurrency: {},
      readyByCurrency: { EUR: 8_000 },
    });
    expect(row.ready.amount).toBe(50);
    expect(row.short.amount).toBe(30);
    expect(row.free.amount).toBe(0);
  });

  it("has no short segment and keeps the full reserved amount in ready when covered", () => {
    const [row] = buildBalanceRows({
      availableByCurrency: { EUR: 8_000 },
      pendingByCurrency: { EUR: 2_000 },
      readyByCurrency: { EUR: 3_000 },
    });
    expect(row.short.amount).toBe(0);
    expect(row.ready.amount).toBe(30);
  });

  it("labels the shortfall when reserved payouts exceed the available balance", () => {
    const [row] = buildBalanceRows({
      availableByCurrency: { EUR: 5_000 },
      pendingByCurrency: {},
      readyByCurrency: { EUR: 8_000 },
    });
    expect(row.shortfallLabel).toMatch(/30\.00 short$/);
  });

  it("has no shortfall label when reserved payouts are covered", () => {
    const [row] = buildBalanceRows({
      availableByCurrency: { EUR: 8_000 },
      pendingByCurrency: { EUR: 2_000 },
      readyByCurrency: { EUR: 3_000 },
    });
    expect(row.shortfallLabel).toBeNull();
  });
});
