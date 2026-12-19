import { describe, expect, it } from "vitest";
import { D } from "@/lib/finance-engine/decimal";
import { sar, ZERO, type Halalas } from "@/lib/finance-engine/money";
import type { MarkedHolding } from "@/lib/finance-engine/portfolio";
import { PRODUCTS } from "@/lib/market/products";
import { CATEGORY_CLASS, classOfSymbol, currentMix } from "./drift";

const h = (symbol: string, value: Halalas | null): MarkedHolding => ({
  symbol,
  units: new D(1),
  cost: ZERO,
  avgCost: ZERO,
  status: value === null ? "missing" : "fresh",
  markHalalas: value,
  observedAt: null,
  value,
  unrealized: null,
  weight: null,
});

describe("drift mix", () => {
  it("maps every registry category (a new category must be classified on purpose)", () => {
    for (const p of PRODUCTS) expect(p.category in CATEGORY_CLASS).toBe(true);
  });

  it("classifies by product, keeps mixed and unknown apart, and skips unpriced", () => {
    expect(classOfSymbol("9405.SR")).toBe("gold");
    expect(classOfSymbol("SPUS")).toBe("equity");
    expect(classOfSymbol("4340.SR")).toBeNull();
    const m = currentMix(
      [
        h("9412.SR", sar("500")),
        h("SPUS", sar("100")),
        h("9403.SR", sar("300")),
        h("4340.SR", sar("50")),
        h("XYZ", sar("20")),
        h("9405.SR", null),
      ],
      sar("75"),
    );
    expect(m.values).toEqual({
      cash: sar("75"),
      sukuk: sar("300"),
      equity: sar("600"),
      gold: ZERO,
    });
    expect(m.unclassified.map((u) => u.symbol)).toEqual(["4340.SR", "XYZ"]);
    expect(m.unvalued).toEqual(["9405.SR"]);
  });
});
