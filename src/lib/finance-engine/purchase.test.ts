import { expect, it } from "vitest";
import { sar, ZERO } from "./money";
import { assessPurchase } from "./purchase";

const purchase = {
  price: sar(180000),
  financingMonths: 72,
  downPayment: ZERO,
  financingCost: ZERO,
  monthlyOwnershipCost: ZERO,
  resaleAfter5y: ZERO,
  alternativeAnnualReturn: 0,
  incomeYield: 0,
};
const home = {
  confirmedCash: sar(200000),
  emergencyReserveTarget: ZERO,
  monthlySurplus: sar(2500),
  dreams: [],
};

it("rejects monthly deficits even with no dreams and enough cash", () => {
  const result = assessPurchase(purchase, { ...home, monthlySurplus: sar(1000) });
  expect(result.monthlyExcessOverSurplus).toBe(sar(1500));
  expect(result.verdict).toBe("not_affordable");
  expect(assessPurchase(purchase, home).verdict).toBe("affordable");
  const extra = { ...purchase, monthlyOwnershipCost: sar("0.01") };
  expect(assessPurchase(extra, home).verdict).toBe("not_affordable");
});

it("counts the remaining obligation once and avoids installment rounding drift", () => {
  for (const financingMonths of [36, 60, 72]) {
    const result = assessPurchase(
      { ...purchase, financingMonths, downPayment: sar(10000), financingCost: sar(1001) },
      home,
    );
    expect(result.fiveYearNetWorthImpact).toBe(sar(-181001));
  }
});
