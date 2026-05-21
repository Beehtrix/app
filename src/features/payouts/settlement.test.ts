import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  db: {
    invoice: { findFirst: vi.fn() },
    campaignLineItem: { aggregate: vi.fn() },
    campaign: { findUnique: vi.fn() },
  },
}));

vi.mock("@/lib/stripe", () => ({
  stripe: {
    balanceTransactions: { retrieve: vi.fn() },
    invoices: { retrieve: vi.fn() },
    charges: { retrieve: vi.fn() },
  },
}));

import { db } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import {
  proportionalEurSplit,
  readCreatorSettlement,
  resolveBrandSideSettlement,
} from "./settlement";

function buildTransfer(
  destination_payment: Stripe.Transfer["destination_payment"],
): Stripe.Transfer {
  return {
    id: "tr_123",
    destination_payment,
  } as unknown as Stripe.Transfer;
}

describe("readCreatorSettlement", () => {
  it("returns the EUR amount unchanged for EUR-account creators (no FX)", async () => {
    const dest = {
      id: "py_eur",
      amount: 9_200,
      currency: "eur",
      balance_transaction: null,
    } as unknown as Stripe.Charge;

    const out = await readCreatorSettlement({
      transfer: buildTransfer(dest),
      stripeAccountId: "acct_eur",
    });

    expect(out).toEqual({
      creatorAmountCents: 9_200,
      creatorCurrency: "eur",
      exchangeRate: 1,
    });
  });

  it("reads USD landed amount + exchange rate from an inline balance transaction", async () => {
    const bt = {
      amount: 9_936,
      currency: "usd",
      exchange_rate: 1.08,
    } as unknown as Stripe.BalanceTransaction;
    const dest = {
      id: "py_usd",
      amount: 9_936,
      currency: "usd",
      balance_transaction: bt,
    } as unknown as Stripe.Charge;

    const out = await readCreatorSettlement({
      transfer: buildTransfer(dest),
      stripeAccountId: "acct_usd",
    });

    expect(out).toEqual({
      creatorAmountCents: 9_936,
      creatorCurrency: "usd",
      exchangeRate: 1.08,
    });
  });

  it("retrieves the balance transaction by id on the connected account when not expanded", async () => {
    vi.mocked(stripe.balanceTransactions.retrieve).mockResolvedValueOnce({
      amount: 9_936,
      currency: "usd",
      exchange_rate: 1.08,
    } as unknown as Stripe.Response<Stripe.BalanceTransaction>);

    const dest = {
      id: "py_usd",
      amount: 9_936,
      currency: "usd",
      balance_transaction: "txn_abc",
    } as unknown as Stripe.Charge;

    const out = await readCreatorSettlement({
      transfer: buildTransfer(dest),
      stripeAccountId: "acct_usd",
    });

    expect(stripe.balanceTransactions.retrieve).toHaveBeenCalledWith(
      "txn_abc",
      undefined,
      { stripeAccount: "acct_usd" },
    );
    expect(out.exchangeRate).toBe(1.08);
  });

  it("throws when destination_payment is missing (caller must expand)", async () => {
    await expect(
      readCreatorSettlement({
        transfer: buildTransfer(undefined),
        stripeAccountId: "acct_x",
      }),
    ).rejects.toThrow(/destination_payment/);
  });

  it("throws when destination_payment is an unexpanded id", async () => {
    await expect(
      readCreatorSettlement({
        transfer: buildTransfer("py_unexpanded" as unknown as Stripe.Charge),
        stripeAccountId: "acct_x",
      }),
    ).rejects.toThrow(/destination_payment/);
  });
});

describe("proportionalEurSplit", () => {
  it("EUR-brand passthrough: eurReceived == brandTotal collapses to identity", () => {
    expect(
      proportionalEurSplit({
        eurReceivedCents: 10_000,
        brandInvoiceTotalCents: 10_000,
        lineItemBrandAmountCents: 3_333,
      }),
    ).toBe(3_333);
  });

  it("non-EUR brand, single line item: returns the full EUR amount", () => {
    expect(
      proportionalEurSplit({
        eurReceivedCents: 9_200,
        brandInvoiceTotalCents: 10_000,
        lineItemBrandAmountCents: 10_000,
      }),
    ).toBe(9_200);
  });

  it("non-EUR brand, multi-line: splits proportionally with per-item rounding", () => {
    expect(
      proportionalEurSplit({
        eurReceivedCents: 9_200,
        brandInvoiceTotalCents: 10_000,
        lineItemBrandAmountCents: 3_333,
      }),
    ).toBe(3_066);
    expect(
      proportionalEurSplit({
        eurReceivedCents: 9_200,
        brandInvoiceTotalCents: 10_000,
        lineItemBrandAmountCents: 3_334,
      }),
    ).toBe(3_067);
  });

  it("rounds half values consistently with Math.round", () => {
    expect(
      proportionalEurSplit({
        eurReceivedCents: 1,
        brandInvoiceTotalCents: 2,
        lineItemBrandAmountCents: 1,
      }),
    ).toBe(1);
  });

  it("rounding drift across line items is bounded by Stripe's EUR cap", () => {
    const eur = 9_201;
    const total = 9_999;
    const a = proportionalEurSplit({
      eurReceivedCents: eur,
      brandInvoiceTotalCents: total,
      lineItemBrandAmountCents: 3_333,
    });
    const b = proportionalEurSplit({
      eurReceivedCents: eur,
      brandInvoiceTotalCents: total,
      lineItemBrandAmountCents: 3_333,
    });
    const c = proportionalEurSplit({
      eurReceivedCents: eur,
      brandInvoiceTotalCents: total,
      lineItemBrandAmountCents: 3_333,
    });
    expect([a, b, c]).toEqual([3_067, 3_067, 3_067]);
    expect(a + b + c).toBe(9_201);
  });

  it("throws on invalid inputs", () => {
    expect(() =>
      proportionalEurSplit({
        eurReceivedCents: 100,
        brandInvoiceTotalCents: 0,
        lineItemBrandAmountCents: 50,
      }),
    ).toThrow();
    expect(() =>
      proportionalEurSplit({
        eurReceivedCents: Number.NaN,
        brandInvoiceTotalCents: 100,
        lineItemBrandAmountCents: 50,
      }),
    ).toThrow();
    expect(() =>
      proportionalEurSplit({
        eurReceivedCents: 100,
        brandInvoiceTotalCents: 100,
        lineItemBrandAmountCents: -1,
      }),
    ).toThrow();
  });
});

describe("resolveBrandSideSettlement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function mockBrandInvoice(
    lineItemTotal: number,
    platformFeeAmount: number,
    chargeBalanceTransaction: Partial<Stripe.BalanceTransaction> | null,
  ) {
    vi.mocked(db.invoice.findFirst).mockResolvedValue({
      stripeInvoiceId: "in_brand_1",
    } as never);
    vi.mocked(db.campaignLineItem.aggregate).mockResolvedValue({
      _sum: { amount: lineItemTotal },
    } as never);
    vi.mocked(db.campaign.findUnique).mockResolvedValue({
      platformFeeAmount,
    } as never);
    const charge = {
      id: "ch_test",
      payment_method_details: { type: "card" },
      balance_transaction: chargeBalanceTransaction,
    } as unknown as Stripe.Charge;
    vi.mocked(stripe.invoices.retrieve).mockResolvedValue({
      payments: {
        data: [
          {
            is_default: true,
            status: "paid",
            payment: {
              type: "payment_intent",
              payment_intent: { latest_charge: charge },
            },
          },
        ],
      },
    } as never);
    vi.mocked(stripe.charges.retrieve).mockResolvedValue(charge as never);
  }

  it("includes platformFeeAmount in the brand-invoice denominator (regression: creators were receiving the platform fee EUR portion)", async () => {
    // Brand pays $5,682 (USD) = $4,448 line items + $1,234 platform fee.
    // Stripe converts to EUR at 0.860657 → BalanceTransaction.amount = €4,890.25.
    // This single creator's line item is $3,214.
    // Correct: round(489_025 * 321_400 / 568_200) = 276_615 — the EUR equivalent of $3,214.
    // Buggy (denominator = line-items only, 444_800): would yield ~353_336, paying out the platform fee too.
    mockBrandInvoice(444_800, 123_400, {
      amount: 489_025,
      currency: "eur",
      exchange_rate: 0.860657,
    });

    const result = await resolveBrandSideSettlement({
      payoutId: "po_1",
      campaignId: "camp_1",
      brandCurrency: "USD",
      lineItemBrandAmountCents: 321_400,
    });

    expect(result.kind).toBe("resolved");
    if (result.kind !== "resolved") return;
    expect(result.eurAmountCents).toBe(276_615);
    expect(result.brandToEurFxRate).toBe(0.860657);
  });

  it("EUR-brand passthrough: creator gets exactly the line-item amount (no platform-fee leak)", async () => {
    // Brand pays €5,682 (€4,448 line items + €1,234 platform fee).
    // EUR branch: eurReceived = brandInvoiceTotal, so split → lineItem exactly.
    mockBrandInvoice(444_800, 123_400, null);

    const result = await resolveBrandSideSettlement({
      payoutId: "po_2",
      campaignId: "camp_2",
      brandCurrency: "EUR",
      lineItemBrandAmountCents: 321_400,
    });

    expect(result.kind).toBe("resolved");
    if (result.kind !== "resolved") return;
    expect(result.eurAmountCents).toBe(321_400);
    expect(result.brandToEurFxRate).toBe(1);
  });

  it("ineligible when neither line items nor platform fee are positive", async () => {
    mockBrandInvoice(0, 0, null);
    const result = await resolveBrandSideSettlement({
      payoutId: "po_3",
      campaignId: "camp_3",
      brandCurrency: "EUR",
      lineItemBrandAmountCents: 0,
    });
    expect(result.kind).toBe("ineligible");
  });
});
