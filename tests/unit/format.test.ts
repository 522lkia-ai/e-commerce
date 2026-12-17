import { describe, it, expect, afterEach, vi } from "vitest";
import { ago, fmtDate, fmtDateTime, money, moneyShort, num, pct, plural } from "@/utils/format";

describe("num", () => {
  it("groups the digits the Indian way", () => {
    expect(num(1234567)).toBe("12,34,567");
    expect(num(999)).toBe("999");
  });

  it("treats empty values as zero", () => {
    expect(num(null)).toBe("0");
    expect(num(undefined)).toBe("0");
    expect(num("")).toBe("0");
  });
});

describe("money", () => {
  it("rounds to the rupee and prefixes the symbol", () => {
    expect(money(1234.56)).toBe("₹1,235");
    expect(money(0)).toBe("₹0");
  });

  it("keeps the sign of a negative amount", () => {
    expect(money(-1500)).toBe("₹-1,500");
  });
});

describe("moneyShort", () => {
  it("uses the Indian units above a thousand", () => {
    expect(moneyShort(1e7)).toBe("₹1Cr");
    expect(moneyShort(2.5e7)).toBe("₹2.5Cr");
    expect(moneyShort(1.5e5)).toBe("₹1.5L");
    expect(moneyShort(25000)).toBe("₹25k");
  });

  it("falls back to the full amount below ten thousand", () => {
    expect(moneyShort(999)).toBe("₹999");
  });
});

describe("pct", () => {
  it("rounds to the nearest percent", () => {
    expect(pct(3, 4)).toBe(75);
    expect(pct(1, 3)).toBe(33);
  });

  it("returns zero instead of dividing by zero", () => {
    expect(pct(5, 0)).toBe(0);
  });
});

describe("dates", () => {
  it("formats a date in the Indian style", () => {
    expect(fmtDate(new Date(2026, 2, 5))).toBe("5 Mar 2026");
  });

  it("formats a date with its time, without the year", () => {
    const text = fmtDateTime(new Date(2026, 2, 5, 14, 30));
    expect(text).toContain("5 Mar");
    expect(text).toMatch(/02:30|14:30/);
  });
});

describe("ago", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("describes how long ago something happened", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-05T12:00:00Z"));
    expect(ago("2026-03-05T11:59:30Z")).toBe("just now");
    expect(ago("2026-03-05T11:30:00Z")).toBe("30m ago");
    expect(ago("2026-03-05T09:00:00Z")).toBe("3h ago");
    expect(ago("2026-03-03T12:00:00Z")).toBe("2d ago");
  });

  it("falls back to the date after a week", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-20T12:00:00Z"));
    expect(ago("2026-03-05T12:00:00Z")).toBe("5 Mar 2026");
  });
});

describe("plural", () => {
  it("uses the singular for exactly one", () => {
    expect(plural(1, "order")).toBe("1 order");
    expect(plural(2, "order")).toBe("2 orders");
    expect(plural(0, "order")).toBe("0 orders");
  });

  it("takes an explicit plural form", () => {
    expect(plural(3, "person", "people")).toBe("3 people");
  });
});
