import { describe, expect, it } from "vitest";
import { distributePlatformFeeAcrossPayouts } from "./transfer-math";

describe("distributePlatformFeeAcrossPayouts", () => {
  it("returns all-zeros when the campaign has no platform fee", () => {
    expect(
      distributePlatformFeeAcrossPayouts({
        payoutLineItemAmounts: [10000, 20000],
        campaignPlatformFeeAmount: 0,
      }),
    ).toEqual([0, 0]);
  });

  it("splits proportionally across equal payouts", () => {
    expect(
      distributePlatformFeeAcrossPayouts({
        payoutLineItemAmounts: [10000, 10000],
        campaignPlatformFeeAmount: 2000,
      }),
    ).toEqual([1000, 1000]);
  });

  it("splits proportionally across unequal payouts", () => {
    expect(
      distributePlatformFeeAcrossPayouts({
        payoutLineItemAmounts: [30000, 10000],
        campaignPlatformFeeAmount: 4000,
      }),
    ).toEqual([3000, 1000]);
  });

  it("the last payout absorbs the rounding residual so the sum is exact", () => {
    const out = distributePlatformFeeAcrossPayouts({
      payoutLineItemAmounts: [100, 100, 100],
      campaignPlatformFeeAmount: 100,
    });
    expect(out.reduce((s, n) => s + n, 0)).toBe(100);
    expect(out).toEqual([33, 33, 34]);
  });

  it("is safe when payouts all sum to zero (no division by zero)", () => {
    expect(
      distributePlatformFeeAcrossPayouts({
        payoutLineItemAmounts: [0, 0],
        campaignPlatformFeeAmount: 500,
      }),
    ).toEqual([0, 0]);
  });
});
