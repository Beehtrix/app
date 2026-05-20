import { describe, expect, it } from "vitest";
import { idempotencyKey } from "./idempotency";

describe("idempotencyKey", () => {
  it("composes payoutId, attempt, and step into the canonical Stripe key", () => {
    expect(idempotencyKey("po_abc", 0, "invoice")).toBe(
      "payout_po_abc_a0_invoice",
    );
  });

  it("changes the key when the attempt counter is bumped (so retries escape Stripe's 24h cache)", () => {
    const a0 = idempotencyKey("po_abc", 0, "invoice");
    const a1 = idempotencyKey("po_abc", 1, "invoice");
    expect(a0).not.toBe(a1);
    expect(a1).toBe("payout_po_abc_a1_invoice");
  });

  it("changes the key per step (so different Stripe calls in the same attempt aren't deduped together)", () => {
    const attempt = 2;
    const steps = [
      "buyer_customer",
      "invoice_item",
      "invoice",
      "invoice_finalize",
      "invoice_pay",
    ];
    const keys = steps.map((step) => idempotencyKey("po_abc", attempt, step));
    expect(new Set(keys).size).toBe(steps.length);
  });

  it("is deterministic for the same inputs", () => {
    expect(idempotencyKey("po_abc", 3, "invoice")).toBe(
      idempotencyKey("po_abc", 3, "invoice"),
    );
  });
});
