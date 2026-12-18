import { describe, expect, it } from "vitest";
import { planCar } from "./car";
import { goldPurchase } from "./gold";
import { sar, toSar, ZERO } from "./money";
import { operatingPnL, photoUpgrade } from "./photography";

describe("car planner", () => {
  const base = {
    price: sar(200000),
    annualInflation: "0.03",
    saved: sar(100000),
    monthly: sar(2000),
    insurance: sar(6000),
    registration: sar(500),
    maintenance: sar(2500),
    tires: sar(1000),
    fuel: sar(4800),
    warranty: ZERO,
    resale3y: sar(130000),
    resale5y: sar(100000),
    financingTotal: sar(236000),
  };
  it("prices in 2-year inflation and reports the cash gap honestly", () => {
    const c = planCar(base);
    expect(c.futurePrice).toBe(sar(212180)); // 200,000 × 1.03²
    expect(c.cashAtDeadline).toBe(sar(148000));
    expect(c.gap).toBe(sar(64180));
    expect(c.requiredMonthly).toBe(sar("4674.17"));
    expect(c.unrealisticReturn).toBe(true);
    expect(c.todayEquivalentBudget).toBe(sar("139504.19"));
  });
  it("computes 3/5-year total cost of ownership and financing extra", () => {
    const c = planCar(base);
    expect(c.annualRunning).toBe(sar(14800));
    expect(c.tco3y).toBe(sar(114400)); // 200,000 + 44,400 − 130,000
    expect(c.tco5y).toBe(sar(174000));
    expect(c.depreciation5y).toBe(sar(100000));
    expect(c.financingExtra).toBe(sar(36000));
    expect(c.monthsAtFixedPrice).toBe(57);
  });
});

describe("gold calculator", () => {
  const common = {
    grams: 10,
    pricePerPureGram: "400",
    makingCharge: sar(500),
    dealerDiscount: "0.03",
    storage: ZERO,
  };
  it("jewellery 21K pays 15% VAT on metal + making", () => {
    const g = goldPurchase({ ...common, kind: "jewelry", karat: 21 });
    expect(g.pureGrams.toString()).toBe("8.75");
    expect(g.metalValue).toBe(sar(3500));
    expect(g.vat).toBe(sar(600));
    expect(g.totalCost).toBe(sar(4600));
    expect(g.instantBuyback).toBe(sar(3395));
    expect(g.liquidationGap).toBe(sar(-1205));
    expect(g.breakEvenPerPureGram!.toFixed(2)).toBe("541.97");
  });
  it("24K investment bullion is treated as 0% VAT; 22K bullion is not", () => {
    expect(goldPurchase({ ...common, kind: "bullion", karat: 24, makingCharge: sar(50) }).vat).toBe(
      ZERO,
    );
    expect(goldPurchase({ ...common, kind: "bullion", karat: 22 }).vatRate.toString()).toBe("0.15");
    expect(() => goldPurchase({ ...common, kind: "jewelry", karat: 25 })).toThrow();
  });
});

describe("photography upgrade & P&L", () => {
  const p = {
    use: "business" as const,
    newPrice: sar(14000),
    oldSale: sar(4000),
    lifeMonths: 36,
    finalValue: sar(3000),
    financeCost: ZERO,
    monthlyCosts: sar(150),
    sessionPrice: sar(600),
    sessionVariableCost: sar(100),
    bookingsConservative: 2,
    bookingsOptimistic: 5,
    altAnnualReturn: "0.05",
    monthlyRent: sar(400),
    usedPrice: sar(9000),
  };
  it("break-even sessions, payback and NPV", () => {
    const r = photoUpgrade(p);
    expect(r.upgradeCost).toBe(sar(10000));
    expect(r.contributionPerSession).toBe(sar(500));
    expect(r.breakEvenSessions).toBe(25); // (10,000 + 5,400 − 3,000) / 500 = 24.8
    const cons = r.scenarios[1]!;
    expect(cons.monthlyNet).toBe(sar(850));
    expect(cons.paybackMonths).toBe(12);
    expect(cons.roi!.toFixed(3)).toBe("2.360");
    expect(cons.npv > 0n).toBe(true);
    expect(r.rentTotal).toBe(sar(14400));
    expect(r.usedNet).toBe(sar(5000));
    expect(r.advice).toBe("lock_old_sale_first");
  });
  it("joy use never forces income and points to the enjoyment wallet", () => {
    const r = photoUpgrade({ ...p, use: "joy" });
    expect(r.scenarios.every((s) => s.sessionsPerMonth === 0)).toBe(true);
    expect(r.advice).toBe("use_enjoyment_wallet");
  });
  it("monthly and annual operating P&L", () => {
    const m = operatingPnL({
      sessionsPerMonth: 6,
      sessionPrice: sar(600),
      variableCostPerSession: sar(100),
      fixedMonthly: sar(900),
    });
    expect(toSar(m.netProfit).toString()).toBe("2100");
    expect(m.margin!.toFixed(4)).toBe("0.5833");
    expect(
      operatingPnL(
        {
          sessionsPerMonth: 6,
          sessionPrice: sar(600),
          variableCostPerSession: sar(100),
          fixedMonthly: sar(900),
        },
        12,
      ).netProfit,
    ).toBe(sar(25200));
  });
});
