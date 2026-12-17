import { describe, expect, it } from "vitest";
import { daysUntil, formatMoney, maskPhone, plural } from "../format";

describe("maskPhone", () => {
  it.each([
    ["11", "(11"],
    ["1198765", "(11) 9876-5"],
    ["1133224455", "(11) 3322-4455"],
    ["11987654321", "(11) 98765-4321"],
    ["(11) 98765-43219999", "(11) 98765-4321"],
  ])("formats %s as %s", (input, expected) => {
    expect(maskPhone(input)).toBe(expected);
  });
});

describe("formatMoney", () => {
  it("uses Brazilian currency format", () => {
    // Intl uses a non-breaking space after "R$".
    expect(formatMoney(18500).replace(/\s/g, " ")).toBe("R$ 18.500");
  });
});

describe("daysUntil", () => {
  it("counts whole days from today", () => {
    const today = new Date(2026, 11, 17, 15, 30);
    expect(daysUntil("2026-12-17", today)).toBe(0);
    expect(daysUntil("2026-12-22", today)).toBe(5);
    expect(daysUntil("2026-12-10", today)).toBe(-7);
  });
});

describe("plural", () => {
  it("picks the form by count", () => {
    expect(plural(1, "negócio", "negócios")).toBe("1 negócio");
    expect(plural(3, "negócio", "negócios")).toBe("3 negócios");
  });
});
