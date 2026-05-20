import type Stripe from "stripe";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/stripe", () => ({
  stripe: {
    balanceTransactions: {
      retrieve: vi.fn(),
    },
  },
}));

import { stripe } from "@/lib/stripe";
import { proportionalEurSplit, readCreatorSettlement } from "./settlement";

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
