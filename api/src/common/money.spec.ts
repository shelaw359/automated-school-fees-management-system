import { describe, expect, it } from "vitest";
import { addMoney, fromCents, subtractMoney, toCents } from "./money.js";

describe("money helpers", () => {
  it("converts amounts to whole cents", () => {
    expect(toCents("27500.00")).toBe(2750000);
    expect(toCents("0.10")).toBe(10);
    expect(toCents("0.1")).toBe(10);
    expect(toCents("19")).toBe(1900);
  });

  it("handles negative amounts", () => {
    expect(toCents("-5.50")).toBe(-550);
    expect(fromCents(-550)).toBe("-5.50");
  });

  it("formats cents back to two decimals", () => {
    expect(fromCents(30)).toBe("0.30");
    expect(fromCents(2750000)).toBe("27500.00");
  });

  it("adds without floating-point errors", () => {
    // 0.1 + 0.2 is 0.30000000000000004 with ordinary numbers
    expect(addMoney(["0.10", "0.20"])).toBe("0.30");
    expect(addMoney(["20000.00", "3000.00", "2500.50"])).toBe("25500.50");
    expect(addMoney([])).toBe("0.00");
  });

  it("subtracts exactly", () => {
    expect(subtractMoney("100.00", "0.01")).toBe("99.99");
    expect(subtractMoney("27500.00", "10000.00")).toBe("17500.00");
    expect(subtractMoney("100.00", "100.00")).toBe("0.00");
  });
});