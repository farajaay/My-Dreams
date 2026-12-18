import { describe, expect, it } from "vitest";
import { sar } from "@/lib/finance-engine/money";
import { addMonthsIso, todayRiyadh } from "./date";
import { moneyToInput, parseInteger, parseMoney, parsePercent } from "./parse";

describe("input parsing", () => {
  it("distinguishes empty (not entered) from zero", () => {
    expect(parseMoney("")).toEqual({ ok: true, value: null });
    expect(parseMoney("٠")).toEqual({ ok: true, value: sar(0) });
  });
  it("accepts Arabic digits, separators and currency suffix", () => {
    expect(parseMoney("١٢٬٥٠٠٫٧٥ ر.س")).toEqual({ ok: true, value: sar("12500.75") });
    expect(parseMoney("12,500")).toEqual({ ok: true, value: sar(12500) });
  });
  it("rejects sub-halala and junk", () => {
    expect(parseMoney("1.005").ok).toBe(false);
    expect(parseMoney("abc").ok).toBe(false);
    expect(parseMoney("-5").ok).toBe(false);
  });
  it("parses integers and percents", () => {
    expect(parseInteger("٦")).toEqual({ ok: true, value: 6 });
    expect(parseInteger("2000").ok).toBe(false);
    expect(parsePercent("٤٫٥٪")).toEqual({ ok: true, value: "0.045" });
  });
  it("round-trips money to input text", () => {
    expect(moneyToInput(sar("1234.5"))).toBe("1234.50");
    expect(moneyToInput(sar(100))).toBe("100");
    expect(moneyToInput(null)).toBe("");
  });
  it("dates in Riyadh and month arithmetic", () => {
    expect(todayRiyadh(new Date("2026-12-17T22:30:00Z"))).toBe("2026-12-18");
    expect(addMonthsIso("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonthsIso("2027-11-15", 3)).toBe("2028-02-15");
  });
});
