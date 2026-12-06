import { describe, expect, it } from "vitest";
import { formatKsh, kenyaDate } from "./format.js";

describe("formatting helpers", () => {
  it("formats amounts in shillings with separators and two decimals", () => {
    expect(formatKsh("19000.00")).toBe("KSh 19,000.00");
    expect(formatKsh("46500.00")).toBe("KSh 46,500.00");
    expect(formatKsh("0.5")).toBe("KSh 0.50");
  });

  it("moves to the next day after 21:00 UTC, because Kenya is UTC+3", () => {
    // 22:30 UTC on 31 December is 01:30 on 1 January in Kenya
    expect(kenyaDate(new Date("2026-12-31T22:30:00Z"))).toBe("2027-01-01");
  });

  it("stays on the same day before 21:00 UTC", () => {
    expect(kenyaDate(new Date("2026-12-31T20:59:00Z"))).toBe("2026-12-31");
  });
});