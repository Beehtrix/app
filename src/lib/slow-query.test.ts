import { describe, expect, it } from "vitest";
import { slowQueryFields } from "./slow-query";

describe("slowQueryFields", () => {
  it("ignores a command under the threshold", () => {
    expect(
      slowQueryFields({ query: "db.brand.aggregate([])", duration: 499 }),
    ).toBeNull();
  });

  it("names the collection and command of a slow one, without the query text", () => {
    expect(
      slowQueryFields({
        query: 'db.user.findOne({ email: "someone@example.com" })',
        duration: 3104.6,
      }),
    ).toEqual({ collection: "user", command: "findOne", durationMs: 3105 });
  });

  it("logs a slow command whose text it cannot parse", () => {
    expect(slowQueryFields({ query: "ping", duration: 900 })).toEqual({
      collection: null,
      command: null,
      durationMs: 900,
    });
  });
});
