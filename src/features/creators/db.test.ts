import { describe, expect, it } from "vitest";
import { verifiedCreatorsOnly } from "./db";

describe("verifiedCreatorsOnly", () => {
  it("keeps only creators whose stripeVerified flag is true", () => {
    const input = [
      { id: "a", stripeVerified: true },
      { id: "b", stripeVerified: false },
      { id: "c", stripeVerified: true },
    ];
    expect(verifiedCreatorsOnly(input).map((c) => c.id)).toEqual(["a", "c"]);
  });

  it("preserves additional fields on the input shape", () => {
    const [out] = verifiedCreatorsOnly([
      { id: "a", stripeVerified: true, name: "Ada", extras: { followers: 1 } },
    ]);
    expect(out.name).toBe("Ada");
    expect(out.extras.followers).toBe(1);
  });

  it("returns an empty array when nothing matches", () => {
    expect(verifiedCreatorsOnly([{ id: "x", stripeVerified: false }])).toEqual(
      [],
    );
  });
});
