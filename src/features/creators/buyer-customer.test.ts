import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({
  setCreatorStripeBuyerCustomerId: vi.fn(),
}));

vi.mock("./stripe", () => ({
  createBuyerCustomer: vi.fn(),
  updateBuyerCustomerEmail: vi.fn(),
}));

import { ensurePlatformBuyerCustomer } from "./buyer-customer";
import { setCreatorStripeBuyerCustomerId } from "./db";
import { createBuyerCustomer, updateBuyerCustomerEmail } from "./stripe";

function basePlatform() {
  return {
    legalName: "Eggflame BV",
    contactEmail: "billing@eggflame.com",
    taxId: "NL000",
    taxIdType: "eu_vat",
    address: null,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ensurePlatformBuyerCustomer", () => {
  it("creates a new buyer customer when none is cached, persists it on the creator, and keys idempotency on creatorId", async () => {
    vi.mocked(createBuyerCustomer).mockResolvedValue({
      id: "cus_new",
    } as never);

    const id = await ensurePlatformBuyerCustomer({
      creator: {
        id: "cr_fresh",
        stripeAccountId: "acct_2",
        stripeBuyerCustomerId: null,
      },
      platform: basePlatform(),
    });

    expect(id).toBe("cus_new");
    expect(createBuyerCustomer).toHaveBeenCalledWith(
      expect.objectContaining({
        stripeAccountId: "acct_2",
        idempotencyKey: "creator-cr_fresh-buyer-customer",
      }),
    );
    expect(setCreatorStripeBuyerCustomerId).toHaveBeenCalledWith(
      "cr_fresh",
      "cus_new",
    );
    expect(updateBuyerCustomerEmail).not.toHaveBeenCalled();
  });

  it("throws when the creator has no stripeAccountId", async () => {
    await expect(
      ensurePlatformBuyerCustomer({
        creator: {
          id: "cr_no_acct",
          stripeAccountId: null,
          stripeBuyerCustomerId: null,
        },
        platform: basePlatform(),
      }),
    ).rejects.toThrow(/stripeAccountId/);
    expect(createBuyerCustomer).not.toHaveBeenCalled();
    expect(updateBuyerCustomerEmail).not.toHaveBeenCalled();
  });

  it("throws when the platform has no contactEmail (Stripe requires it on the buyer customer)", async () => {
    await expect(
      ensurePlatformBuyerCustomer({
        creator: {
          id: "cr_1",
          stripeAccountId: "acct_1",
          stripeBuyerCustomerId: null,
        },
        platform: { ...basePlatform(), contactEmail: null },
      }),
    ).rejects.toThrow(/contactEmail/);
    expect(createBuyerCustomer).not.toHaveBeenCalled();
    expect(updateBuyerCustomerEmail).not.toHaveBeenCalled();
  });

  it("returns the cached buyer customer id and refreshes its email when one is already on the creator", async () => {
    const id = await ensurePlatformBuyerCustomer({
      creator: {
        id: "cr_1",
        stripeAccountId: "acct_1",
        stripeBuyerCustomerId: "cus_cached",
      },
      platform: basePlatform(),
    });

    expect(id).toBe("cus_cached");
    expect(updateBuyerCustomerEmail).toHaveBeenCalledWith({
      stripeAccountId: "acct_1",
      customerId: "cus_cached",
      email: "billing@eggflame.com",
    });
    expect(createBuyerCustomer).not.toHaveBeenCalled();
    expect(setCreatorStripeBuyerCustomerId).not.toHaveBeenCalled();
  });
});
