import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  db: {
    payout: { findUnique: vi.fn(), findMany: vi.fn() },
    invoice: { findFirst: vi.fn() },
    campaignLineItem: { aggregate: vi.fn() },
  },
}));

vi.mock("@/features/creator-invoices/eligibility", () => ({
  isCreatorEligibleForSelfBilling: vi.fn(),
}));

vi.mock("@/features/creator-invoices/issue-self-billed-invoice", () => ({
  issueSelfBilledInvoice: vi.fn(),
}));

vi.mock("@/features/creators/stripe-account", () => ({
  getCreatorStripeAccount: vi.fn(),
}));

vi.mock("@/features/notifications/admin", () => ({
  emitAdminEvent: vi.fn(),
}));

vi.mock("@/features/payouts/db", () => ({
  setPayoutSelfBillingStatus: vi.fn(),
  updatePayoutTransfer: vi.fn(),
}));

vi.mock("@/features/payouts/email", () => ({
  sendPayoutReleasedEmail: vi.fn(),
}));

vi.mock("@/features/payouts/settlement", () => ({
  readCreatorSettlement: vi.fn(),
}));

vi.mock("@/features/payouts/stripe", () => ({
  createStripeTransfer: vi.fn(),
  extractStripeTransferFields: vi.fn(() => ({
    stripeTransferAmount: 0,
    stripeTransferCurrency: "eur",
    stripeTransferCreatedAt: new Date(0),
  })),
  getBrandInvoiceEurSettlement: vi.fn(),
  getInvoiceCharge: vi.fn(),
  isCardPayment: vi.fn(() => false),
}));

vi.mock("@/features/platform/db", () => ({
  getPlatform: vi.fn(),
}));

vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

import { isCreatorEligibleForSelfBilling } from "@/features/creator-invoices/eligibility";
import { issueSelfBilledInvoice } from "@/features/creator-invoices/issue-self-billed-invoice";
import { getCreatorStripeAccount } from "@/features/creators/stripe-account";
import { emitAdminEvent } from "@/features/notifications/admin";
import {
  setPayoutSelfBillingStatus,
  updatePayoutTransfer,
} from "@/features/payouts/db";
import { sendPayoutReleasedEmail } from "@/features/payouts/email";
import { releasePayout } from "@/features/payouts/release-payout";
import { readCreatorSettlement } from "@/features/payouts/settlement";
import {
  createStripeTransfer,
  getBrandInvoiceEurSettlement,
} from "@/features/payouts/stripe";
import { getPlatform } from "@/features/platform/db";
import { db } from "@/lib/prisma";

function buildPayout(overrides: Record<string, unknown> = {}) {
  return {
    id: "po_1",
    campaignId: "cmp_1",
    currency: "EUR",
    stripeTransferId: null,
    stripeTransferAmount: null,
    creatorCurrency: null,
    creatorCurrencyAmount: null,
    creatorInvoice: null,
    selfBillingAttempt: 0,
    campaign: {
      id: "cmp_1",
      referenceId: "REF-1",
      name: "Spring Drop",
      status: "completed",
      currency: "EUR",
    },
    lineItem: {
      id: "li_1",
      amount: 50_000,
      description: "Reel post",
      creator: {
        id: "cr_1",
        stripeAccountId: "acct_1",
        stripeBuyerCustomerId: "cus_1",
        taxId: "TAX1",
        taxCountry: "NL",
        selfBillingAgreedAt: new Date("2026-01-01"),
        organization: { name: "Cool Creator" },
      },
    },
    ...overrides,
  };
}

function happyPathSetup() {
  vi.mocked(getCreatorStripeAccount).mockResolvedValue({
    currentlyDue: [],
    isMerchantActive: true,
    isRecipientActive: true,
    isDetailsSubmitted: true,
    isVerified: true,
  });
  vi.mocked(isCreatorEligibleForSelfBilling).mockReturnValue({
    eligible: true,
  } as never);
  vi.mocked(db.invoice.findFirst).mockResolvedValue({
    stripeInvoiceId: "in_1",
  } as never);
  vi.mocked(db.campaignLineItem.aggregate).mockResolvedValue({
    _sum: { amount: 100_000 },
  } as never);
  vi.mocked(createStripeTransfer).mockResolvedValue({
    id: "tr_1",
    amount: 50_000,
    currency: "eur",
    created: 0,
  } as unknown as Stripe.Transfer);
  vi.mocked(readCreatorSettlement).mockResolvedValue({
    creatorAmountCents: 49_500,
    creatorCurrency: "eur",
  } as never);
  vi.mocked(getPlatform).mockResolvedValue({
    legalName: "Eggflame",
    contactEmail: "ops@example.com",
    taxId: "NL000",
    taxIdType: "vat",
    address: null,
  } as never);
  vi.mocked(issueSelfBilledInvoice).mockResolvedValue(undefined as never);
}

describe("releasePayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns ineligible when the payout is not found", async () => {
    vi.mocked(db.payout.findUnique).mockResolvedValue(null);
    const result = await releasePayout({ payoutId: "po_missing" });
    expect(result).toEqual({
      kind: "ineligible",
      payoutId: "po_missing",
      reason: "Payout not found",
    });
    expect(createStripeTransfer).not.toHaveBeenCalled();
  });

  it("returns already_released when transfer and invoice both exist", async () => {
    vi.mocked(db.payout.findUnique).mockResolvedValue(
      buildPayout({
        stripeTransferId: "tr_existing",
        creatorInvoice: { id: "ci_1" },
      }) as never,
    );
    const result = await releasePayout({ payoutId: "po_1" });
    expect(result).toEqual({
      kind: "already_released",
      payoutId: "po_1",
      transferId: "tr_existing",
    });
    expect(createStripeTransfer).not.toHaveBeenCalled();
  });

  it("defers when the campaign is not yet completed", async () => {
    vi.mocked(db.payout.findUnique).mockResolvedValue(
      buildPayout({ campaign: { ...buildPayout().campaign, status: "active" } }) as never,
    );
    const result = await releasePayout({ payoutId: "po_1" });
    expect(result.kind).toBe("deferred");
    expect(createStripeTransfer).not.toHaveBeenCalled();
  });

  it("marks ineligible when the creator is not Stripe-verified", async () => {
    vi.mocked(db.payout.findUnique).mockResolvedValue(buildPayout() as never);
    vi.mocked(getCreatorStripeAccount).mockResolvedValue({
      currentlyDue: ["external_account"],
      isMerchantActive: false,
      isRecipientActive: false,
      isDetailsSubmitted: true,
      isVerified: false,
    });
    const result = await releasePayout({ payoutId: "po_1" });
    expect(result.kind).toBe("ineligible");
    if (result.kind === "ineligible") {
      expect(result.reason).toContain("external_account");
    }
    expect(createStripeTransfer).not.toHaveBeenCalled();
  });

  it("defers when the brand-invoice charge has not settled in EUR yet (non-EUR brand)", async () => {
    vi.mocked(db.payout.findUnique).mockResolvedValue(
      buildPayout({
        currency: "USD",
        campaign: { ...buildPayout().campaign, currency: "USD" },
      }) as never,
    );
    happyPathSetup();
    vi.mocked(getBrandInvoiceEurSettlement).mockResolvedValue(null);

    const result = await releasePayout({ payoutId: "po_1" });
    expect(result.kind).toBe("deferred");
    expect(createStripeTransfer).not.toHaveBeenCalled();
  });

  it("releases the payout end-to-end on the EUR happy path", async () => {
    vi.mocked(db.payout.findUnique).mockResolvedValue(buildPayout() as never);
    happyPathSetup();

    const result = await releasePayout({ payoutId: "po_1" });

    expect(result).toMatchObject({
      kind: "released",
      payoutId: "po_1",
      transferId: "tr_1",
      amountCents: 50_000,
    });
    expect(createStripeTransfer).toHaveBeenCalledWith(
      expect.objectContaining({
        eurAmountCents: 50_000,
        stripeAccountId: "acct_1",
        idempotencyKey: "payout-po_1",
      }),
    );
    expect(updatePayoutTransfer).toHaveBeenCalledOnce();
    expect(issueSelfBilledInvoice).toHaveBeenCalledOnce();
    expect(setPayoutSelfBillingStatus).toHaveBeenCalledWith("po_1", "issued");
    expect(sendPayoutReleasedEmail).toHaveBeenCalledOnce();
  });

  it("skips Transfer creation on mid-retry when transferId exists but invoice was never issued", async () => {
    vi.mocked(db.payout.findUnique).mockResolvedValue(
      buildPayout({
        stripeTransferId: "tr_prev",
        creatorCurrency: "eur",
        creatorCurrencyAmount: 49_500,
        creatorInvoice: null,
      }) as never,
    );
    happyPathSetup();

    const result = await releasePayout({ payoutId: "po_1" });

    expect(result).toMatchObject({ kind: "released", transferId: "tr_prev" });
    expect(createStripeTransfer).not.toHaveBeenCalled();
    expect(issueSelfBilledInvoice).toHaveBeenCalledOnce();
  });

  it("returns issuance_failed and emits an admin event when self-billed invoice issuance throws", async () => {
    vi.mocked(db.payout.findUnique).mockResolvedValue(buildPayout() as never);
    happyPathSetup();
    vi.mocked(issueSelfBilledInvoice).mockRejectedValue(
      new Error("Stripe API down"),
    );

    const result = await releasePayout({ payoutId: "po_1" });

    expect(result.kind).toBe("issuance_failed");
    if (result.kind === "issuance_failed") {
      expect(result.transferId).toBe("tr_1");
    }
    expect(setPayoutSelfBillingStatus).toHaveBeenCalledWith("po_1", "failed");
    expect(emitAdminEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "self_billing_failed",
        entity: "payout",
        entityId: "po_1",
      }),
    );
    expect(sendPayoutReleasedEmail).not.toHaveBeenCalled();
  });
});
