import { describe, expect, it } from "vitest";
import { pinoOptions } from "../src/lib/logger";

describe("Logger Redaction", () => {
  const censor = pinoOptions.redact.censor;

  it("should redact standard emails", () => {
    expect(censor("test@example.com")).toBe("t****t@example.com");
    expect(censor("john.doe@company.co.uk")).toBe("j****e@company.co.uk");
  });

  it("should redact short local parts correctly", () => {
    expect(censor("me@here.com")).toBe("me****@here.com"); // <= 2 chars
    expect(censor("a@b.com")).toBe("a****@b.com"); // 1 char
  });

  it("should not redact non-email strings", () => {
    expect(censor("not-an-email")).toBe("not-an-email");
    expect(censor("user name")).toBe("user name");
  });

  it("should ignore non-string values", () => {
    expect(censor(123)).toBe(123);
    expect(censor(null)).toBe(null);
    expect(censor(undefined)).toBe(undefined);
    expect(censor(undefined)).toBe(undefined);
    const obj = {};
    expect(censor(obj)).toBe(obj);
  });
});
