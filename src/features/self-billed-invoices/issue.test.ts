import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({
  findSelfBilledInvoiceByPayoutId: vi.fn(),
  createSelfBilledInvoice: vi.fn(),
}));

vi.mock("./stripe", () => ({
  createBuyerInvoiceItem: vi.fn(),
  createDraftSelfBilledInvoice: vi.fn(),
  finalizeSelfBilledInvoice: vi.fn(),
  paySelfBilledInvoiceOutOfBand: vi.fn(),
}));

vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

import { createSelfBilledInvoice, findSelfBilledInvoiceByPayoutId } from "./db";
import { issueSelfBilledInvoice } from "./issue";
import {
  createBuyerInvoiceItem,
  createDraftSelfBilledInvoice,
  finalizeSelfBilledInvoice,
  paySelfBilledInvoiceOutOfBand,
} from "./stripe";

function baseInput() {
  return {
    payout: { id: "po_1" },
    campaign: { id: "cmp_1", referenceId: "REF-1", name: "Spring Drop" },
    creator: {
      id: "cr_1",
      stripeAccountId: "acct_1",
      taxId: null,
      taxCountry: null,
    },
    lineItem: {
      description: "Reel post",
      amountCents: 50_000,
      currency: "EUR",
    },
    buyerCustomerId: "cus_buyer_1",
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("issueSelfBilledInvoice", () => {
  it("runs the full Stripe sequence and persists the row with per-step idempotency keys keyed on payoutId", async () => {
    vi.mocked(findSelfBilledInvoiceByPayoutId).mockResolvedValue(null);
    vi.mocked(createDraftSelfBilledInvoice).mockResolvedValue({
      id: "in_1",
    } as never);
    vi.mocked(finalizeSelfBilledInvoice).mockResolvedValue({
      id: "in_1",
      status: "open",
      number: "EFA-001",
    } as never);
    vi.mocked(paySelfBilledInvoiceOutOfBand).mockResolvedValue({
      id: "in_1",
      status: "paid",
      number: "EFA-001",
      amount_due: 50_000,
      currency: "eur",
      hosted_invoice_url: "https://stripe/host",
      invoice_pdf: "https://stripe/pdf",
      status_transitions: { paid_at: 1_700_000_000 },
    } as never);
    vi.mocked(createSelfBilledInvoice).mockResolvedValue({
      id: "sbi_1",
    } as never);

    const result = await issueSelfBilledInvoice(baseInput());

    expect(createBuyerInvoiceItem).toHaveBeenCalledWith(
      expect.objectContaining({
        stripeAccountId: "acct_1",
        customerId: "cus_buyer_1",
        amountCents: 50_000,
        currency: "eur",
        idempotencyKey: "payout-po_1-invoice-item",
      }),
    );
    expect(createDraftSelfBilledInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: "payout-po_1-invoice",
        metadata: {
          payout_id: "po_1",
          campaign_id: "cmp_1",
          creator_id: "cr_1",
        },
      }),
    );
    expect(finalizeSelfBilledInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceId: "in_1",
        idempotencyKey: "payout-po_1-invoice-finalize",
      }),
    );
    expect(paySelfBilledInvoiceOutOfBand).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceId: "in_1",
        idempotencyKey: "payout-po_1-invoice-pay",
      }),
    );
    expect(createSelfBilledInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        stripeInvoiceId: "in_1",
        payoutId: "po_1",
        campaignId: "cmp_1",
        creatorId: "cr_1",
        stripeInvoiceStatus: "paid",
        stripeInvoiceAmount: 50_000,
        stripeInvoiceHostedUrl: "https://stripe/host",
        stripeInvoicePaidAt: new Date(1_700_000_000 * 1000),
      }),
    );
    expect(result).toEqual({
      selfBilledInvoiceId: "sbi_1",
      stripeInvoiceId: "in_1",
    });
  });

  it("skips the pay step when finalize returns a paid invoice (zero-amount auto-pay)", async () => {
    vi.mocked(findSelfBilledInvoiceByPayoutId).mockResolvedValue(null);
    vi.mocked(createDraftSelfBilledInvoice).mockResolvedValue({
      id: "in_zero",
    } as never);
    vi.mocked(finalizeSelfBilledInvoice).mockResolvedValue({
      id: "in_zero",
      status: "paid",
      number: "EFA-002",
      amount_due: 0,
      currency: "eur",
      hosted_invoice_url: "https://stripe/host-zero",
      invoice_pdf: "https://stripe/pdf-zero",
      status_transitions: { paid_at: 1_700_000_000 },
    } as never);
    vi.mocked(createSelfBilledInvoice).mockResolvedValue({
      id: "sbi_zero",
    } as never);

    await issueSelfBilledInvoice({
      ...baseInput(),
      lineItem: { description: "Free post", amountCents: 0, currency: "EUR" },
    });

    expect(paySelfBilledInvoiceOutOfBand).not.toHaveBeenCalled();
    expect(createSelfBilledInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        stripeInvoiceStatus: "paid",
        stripeInvoiceAmount: 0,
        stripeInvoiceHostedUrl: "https://stripe/host-zero",
      }),
    );
  });

  it("throws if Stripe returns an invoice without an id", async () => {
    vi.mocked(findSelfBilledInvoiceByPayoutId).mockResolvedValue(null);
    vi.mocked(createDraftSelfBilledInvoice).mockResolvedValue({
      id: undefined,
    } as never);

    await expect(issueSelfBilledInvoice(baseInput())).rejects.toThrow(/no id/i);
    expect(finalizeSelfBilledInvoice).not.toHaveBeenCalled();
    expect(createSelfBilledInvoice).not.toHaveBeenCalled();
  });

  it("returns the existing row without calling Stripe when a SelfBilledInvoice already exists for the payout", async () => {
    vi.mocked(findSelfBilledInvoiceByPayoutId).mockResolvedValue({
      id: "sbi_existing",
      stripeInvoiceId: "in_existing",
    } as never);

    const result = await issueSelfBilledInvoice(baseInput());

    expect(result).toEqual({
      selfBilledInvoiceId: "sbi_existing",
      stripeInvoiceId: "in_existing",
    });
    expect(createBuyerInvoiceItem).not.toHaveBeenCalled();
    expect(createDraftSelfBilledInvoice).not.toHaveBeenCalled();
    expect(finalizeSelfBilledInvoice).not.toHaveBeenCalled();
    expect(paySelfBilledInvoiceOutOfBand).not.toHaveBeenCalled();
    expect(createSelfBilledInvoice).not.toHaveBeenCalled();
  });
});
