import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { sar } from "@/lib/finance-engine/money";
import {
  formatInteger,
  formatMoney,
  formatPercent,
  localizeDigits,
  normalizeDigits,
} from "./numbers";

describe("Arabic number formatting", () => {
  it("formats halalas with Arabic-Indic digits and two decimals", () => {
    expect(formatMoney(sar("425000"), "arab").text).toBe("٤٢٥٬٠٠٠٫٠٠ ر.س");
    expect(formatMoney(sar("1234.5"), "latn").text).toBe("1,234.50 ر.س");
  });
  it("handles negatives and tiny values", () => {
    expect(formatMoney(sar("-0.05"), "latn").text).toBe("−0.05 ر.س");
    expect(formatMoney(sar("0"), "arab").text).toBe("٠٫٠٠ ر.س");
  });
  it("formats percents and integers", () => {
    expect(formatPercent(new Decimal("0.042"), "arab")).toBe("٤٫٢٪");
    expect(formatPercent(new Decimal("-0.3"), "latn", 0)).toBe("−30٪");
    expect(formatInteger(12000, "arab")).toBe("١٢٬٠٠٠");
  });
  it("normalizes Arabic-Indic and Persian digits from user input", () => {
    expect(normalizeDigits("١٢٬٥٠٠٫٧٥")).toBe("12,500.75");
    expect(normalizeDigits("۱۲۳")).toBe("123");
    expect(localizeDigits("2026", "arab")).toBe("٢٠٢٦");
    expect(localizeDigits("10.25 و 1,500 و 2026-12-18", "arab")).toBe("١٠٫٢٥ و ١٬٥٠٠ و ٢٠٢٦-١٢-١٨");
  });
});
