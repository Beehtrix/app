import { describe, expect, it } from "vitest";
import { stripeIdempotencyKey } from "./stripe-idempotency";

describe("stripeIdempotencyKey", () => {
  it("composes scope and id for one-shot operations", () => {
    expect(stripeIdempotencyKey("payout", "po_abc")).toBe("payout-po_abc");
  });

  it("appends a step suffix for multi-call sequences", () => {
    expect(
      stripeIdempotencyKey("campaign", "cmp_1", { step: "activation-invoice" }),
    ).toBe("campaign-cmp_1-activation-invoice");
  });

  it("changes the key when attempt is bumped (so retries escape Stripe's 24h cache)", () => {
    const a0 = stripeIdempotencyKey("payout", "po_abc", {
      attempt: 0,
      step: "invoice",
    });
    const a1 = stripeIdempotencyKey("payout", "po_abc", {
      attempt: 1,
      step: "invoice",
    });
    expect(a0).not.toBe(a1);
    expect(a1).toBe("payout-po_abc-a1-invoice");
  });

  it("changes the key per step (so different Stripe calls in the same attempt aren't deduped together)", () => {
    const steps = [
      "buyer-customer",
      "invoice-item",
      "invoice",
      "invoice-finalize",
      "invoice-pay",
    ];
    const keys = steps.map((step) =>
      stripeIdempotencyKey("payout", "po_abc", { attempt: 2, step }),
    );
    expect(new Set(keys).size).toBe(steps.length);
  });

  it("is deterministic for the same inputs", () => {
    expect(
      stripeIdempotencyKey("payout", "po_abc", { attempt: 3, step: "invoice" }),
    ).toBe(
      stripeIdempotencyKey("payout", "po_abc", { attempt: 3, step: "invoice" }),
    );
  });

  it("supports attempt without step", () => {
    expect(stripeIdempotencyKey("payout", "po_abc", { attempt: 2 })).toBe(
      "payout-po_abc-a2",
    );
  });
});
