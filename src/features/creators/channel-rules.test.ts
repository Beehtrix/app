import { describe, expect, it } from "vitest";
import { canDeleteChannel } from "./channel-rules";

describe("canDeleteChannel", () => {
  it("blocks deletion when only one channel remains", () => {
    expect(canDeleteChannel(1)).toEqual({
      allowed: false,
      reason: "A creator must have at least one channel",
    });
  });

  it("blocks when channelCount is 0 (defensive)", () => {
    expect(canDeleteChannel(0).allowed).toBe(false);
  });

  it("allows deletion when there are 2 or more channels", () => {
    expect(canDeleteChannel(2)).toEqual({ allowed: true });
    expect(canDeleteChannel(5)).toEqual({ allowed: true });
  });
});
