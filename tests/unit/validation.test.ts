import { describe, it, expect } from "vitest";
import { EMAIL_PATTERN, passwordStrength, strongEnough } from "@/core/auth/validation";

describe("EMAIL_PATTERN", () => {
  it("accepts a normal address", () => {
    expect(EMAIL_PATTERN.test("admin@dreamspos.com")).toBe(true);
    expect(EMAIL_PATTERN.test("a.b+c@shop.co.in")).toBe(true);
  });

  it("rejects an address without a domain or with a space", () => {
    expect(EMAIL_PATTERN.test("admin@dreamspos")).toBe(false);
    expect(EMAIL_PATTERN.test("admin @dreamspos.com")).toBe(false);
    expect(EMAIL_PATTERN.test("")).toBe(false);
  });
});

describe("passwordStrength", () => {
  it("is zero for an empty password", () => {
    expect(passwordStrength("")).toBe(0);
  });

  it("adds one point per rule met", () => {
    expect(passwordStrength("abcdefgh")).toBe(1);
    expect(passwordStrength("Abcdefgh")).toBe(2);
    expect(passwordStrength("Abcdefg1")).toBe(3);
    expect(passwordStrength("Abcdefg1!")).toBe(4);
  });

  it("never drops below one for a non-empty password", () => {
    expect(passwordStrength("a")).toBe(1);
  });
});

describe("strongEnough", () => {
  it("wants eight characters and three rules", () => {
    expect(strongEnough("Abcdefg1")).toBe(true);
    expect(strongEnough("Abcdefg1!")).toBe(true);
  });

  it("rejects a short or plain password", () => {
    expect(strongEnough("Abc1")).toBe(false);
    expect(strongEnough("abcdefgh")).toBe(false);
  });
});
