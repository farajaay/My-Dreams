/**
 * Audit fixtures A–J (تقرير_التدقيق_المالي_والفني_2.0) and v2.0 fixtures K–P.
 * Expected values are read from src/data/kit/demo-vault-and-tests.json — the single source of truth.
 */
import { describe, expect, it } from "vitest";
import { addBusinessDays, latestSubmission, weekday } from "./calendar";
import { compareDecisions, type DecisionScenario } from "./decisions";
import { totalsByCategory } from "./dreams";
import { demoDreams, fixtureExpected, KIT, kitCalendar } from "./fixtures";
import { planGoal } from "./goals";
import { coverWithdrawal, stressLiquidity } from "./liquidity";
import { fromJsonHalalas, sar, toSar, ZERO } from "./money";
import { project } from "./projection";
import { assessPurchase } from "./purchase";
import { sizeOrder } from "./quotes";
import { growthAllocation, reserveByPriority, splitEqually } from "./reservations";
import { walletStatus } from "./wallet";

const S = (n: number | boolean | undefined) => sar(String(n));

describe("Audit fixtures A–J", () => {
  it("TEST_A — 10k, no saving, 12k trip with 2k reserved: gap 10k, growth never assumed", () => {
    const x = fixtureExpected("TEST_A");
    const p = planGoal({
      target: sar(12000),
      reserved: sar(2000),
      plannedMonthly: ZERO,
      months: 12,
    });
    expect(p.gap).toBe(S(x.gapSar));
    expect(ZERO).toBe(S(x.fundedMonthlySar));
    expect(p.unrealisticReturn).toBe(true); // no flows can grow into 12k
  });

  it("TEST_B — 20k gold in 12m, 5k reserved, 1k/mo: requires 1,250/mo, short 3,000", () => {
    const x = fixtureExpected("TEST_B");
    const p = planGoal({
      target: sar(20000),
      reserved: sar(5000),
      plannedMonthly: sar(1000),
      months: 12,
    });
    expect(p.requiredMonthly).toBe(S(x.requiredMonthlySar));
    expect(p.gap).toBe(S(x.shortfallSar));
    expect(p.fundedAtDate).toBe(sar(17000));
  });

  it("TEST_C — 300k car in 24m: 148k at date, 152k gap, ~50.64% required and flagged", () => {
    const x = fixtureExpected("TEST_C");
    const p = planGoal({
      target: sar(300000),
      reserved: sar(100000),
      plannedMonthly: sar(2000),
      months: 24,
    });
    expect(p.fundedAtDate).toBe(S(x.cashAtDateSar));
    expect(p.gap).toBe(S(x.gapSar));
    expect(p.requiredMonthly).toBe(sar("8333.33"));
    expect(p.requiredAnnualReturn!.times(100).toFixed(2)).toBe(String(x.requiredAnnualReturnPct));
    expect(p.unrealisticReturn).toBe(x.unrealisticReturnFlag);
  });

  it("TEST_D — camera 15k + travel 20k reserved; equal monthly split leaves travel short", () => {
    const x = fixtureExpected("TEST_D");
    const r = reserveByPriority(sar(200000), [
      { id: "camera", priority: 1, requested: sar(15000) },
      { id: "travel", priority: 2, requested: sar(20000) },
    ]);
    expect(r.totalReserved).toBe(S(x.totalReservedSar));
    const split = splitEqually(sar(3000), ["camera", "travel"]);
    const travel = planGoal({
      target: sar(40000),
      reserved: sar(20000),
      plannedMonthly: split.get("travel")!,
      months: 12,
    });
    expect(travel.gap === 0n).toBe(x.travelFundedFull);
  });

  it("TEST_E — 500k, 3k/mo withdrawal, 0%: 464k after a year, depleted in month 167", () => {
    const x = fixtureExpected("TEST_E");
    const p = project({
      start: sar(500000),
      monthlyContribution: ZERO,
      monthlyWithdrawal: sar(3000),
      annualRate: 0,
      months: 200,
    });
    expect(p.path[11]!.closing).toBe(S(x.balanceMonth12Sar));
    expect(p.path[165]!.closing).toBe(sar(2000));
    expect(p.depletionMonth).toBe(x.depletionMonth);
    expect(p.path[166]!.shortfall).toBe(sar(1000));
    expect(p.path[167]!.growth).toBe(ZERO); // no growth after depletion
  });

  it("TEST_F — 2k/mo end-of-month for 12m: 24,000 at 0% and 24,545.16 at 5% effective", () => {
    const x = fixtureExpected("TEST_F");
    const base = {
      start: ZERO,
      monthlyContribution: sar(2000),
      monthlyWithdrawal: ZERO,
      months: 12,
    };
    expect(project({ ...base, annualRate: 0 }).final).toBe(S(x.zeroReturnSar));
    expect(project({ ...base, annualRate: "0.05" }).final).toBe(S(x.fivePctReturnSar));
  });

  it("TEST_G — 50k for 45k then 40k: 45k + 5k reserved, zero free cash", () => {
    const x = fixtureExpected("TEST_G");
    const r = reserveByPriority(sar(50000), [
      { id: "d2", priority: 2, requested: sar(40000) },
      { id: "d1", priority: 1, requested: sar(45000) },
    ]);
    expect(r.reservations[0]!.reserved).toBe(S(x.dream1ReservedSar));
    expect(r.reservations[1]!.reserved).toBe(S(x.dream2ReservedSar));
    expect(r.freeCash).toBe(S(x.freeCashSar));
  });

  it("TEST_H — 100k invested, 0 cash, −30% and 20k need: 70k value, 20k immediate deficit", () => {
    const x = fixtureExpected("TEST_H");
    const s = stressLiquidity({
      invested: sar(100000),
      cash: ZERO,
      marketChange: "-0.3",
      immediateNeed: sar(20000),
    });
    expect(s.postShockInvested).toBe(S(x.postDropValueSar));
    expect(s.immediateLiquidityDeficit).toBe(S(x.immediateLiquidityDeficitSar));
    expect(s.economicNetAfterNeed).toBe(sar(50000));
  });

  it("TEST_I — 50k fully reserved for a near goal: no free cash, no growth allocation", () => {
    const x = fixtureExpected("TEST_I");
    const r = reserveByPriority(sar(50000), [{ id: "near", priority: 1, requested: sar(50000) }]);
    expect(r.freeCash).toBe(S(x.freeCashSar));
    expect(growthAllocation(r.freeCash)).toBe(S(x.growthAllocationSar));
  });

  it("TEST_J — 15k request vs 10k settled source: not covered, 5k gap", () => {
    const x = fixtureExpected("TEST_J");
    const c = coverWithdrawal(sar(15000), [{ id: "sukuk-fund", settledNet: sar(10000) }]);
    expect(c.singleSourceCovers).toBe(x.singleSourceCovers);
    expect(c.gap).toBe(S(x.gapSar));
  });
});

describe("v2.0 fixtures K–P", () => {
  it("TEST_K — photography totals follow the category tag, not the row position", () => {
    const x = fixtureExpected("TEST_K");
    const dreams = demoDreams();
    const before = totalsByCategory(dreams).photography;
    const moved = [...dreams].reverse().map((d, i) => ({ ...d, priority: i + 1 }));
    const after = totalsByCategory(moved).photography;
    expect(after).toEqual(before);
    expect(before.target).toBe(sar(14000));
    // Re-tagging a dream moves its money to the new bucket.
    const retagged = dreams.map((d) =>
      d.id === "dr-3" ? { ...d, category: "photography" as const } : d,
    );
    expect(totalsByCategory(retagged).photography.target).toBe(sar(26000));
    expect(x.photoBucketUsesCategoryTag).toBe(true);
  });

  it("TEST_L — a financed 250k car cascades delays from the lowest-priority dream upward", () => {
    const x = fixtureExpected("TEST_L");
    const a = assessPurchase(
      {
        price: sar(250000),
        financingMonths: 60,
        downPayment: sar(50000),
        financingCost: sar(40000),
        monthlyOwnershipCost: sar(1200),
        resaleAfter5y: sar(100000),
        alternativeAnnualReturn: "0.055",
        incomeYield: "0.04",
      },
      {
        confirmedCash: sar(100000),
        emergencyReserveTarget: sar(24000),
        monthlySurplus: sar(5000),
        dreams: demoDreams(),
      },
    );
    expect(a.immediateNeed).toBe(sar(50000));
    expect(a.monthlyCost).toBe(sar(5200));
    expect(a.freeBudget).toBe(sar(37500));
    expect(a.takenFromReservations).toBe(sar(12500));
    expect(a.reserveSafe).toBe(true);
    const taken = Object.fromEntries(
      a.dreams.map((d) => [d.id, toSar(d.takenFromReservation).toNumber()]),
    );
    expect(taken).toEqual({ "dr-1": 4000, "dr-2": 6000, "dr-3": 2500, "dr-4": 0 });
    const delays = Object.fromEntries(a.dreams.map((d) => [d.id, d.delayMonths]));
    expect(delays).toEqual({ "dr-1": 8, "dr-2": 8, "dr-3": 10, "dr-4": 34 });
    expect(a.monthlyExcessOverSurplus).toBe(sar(200));
    expect(a.verdict).toBe("not_affordable");
    expect(x.calculatesPerDreamDelayMonths).toBe(true);
  });

  it("TEST_L — a cash lens with no monthly cost only delays the raided dreams", () => {
    const a = assessPurchase(
      {
        price: sar(45000),
        financingMonths: 0,
        downPayment: ZERO,
        financingCost: ZERO,
        monthlyOwnershipCost: ZERO,
        resaleAfter5y: ZERO,
        alternativeAnnualReturn: 0,
        incomeYield: 0,
      },
      {
        confirmedCash: sar(100000),
        emergencyReserveTarget: sar(24000),
        monthlySurplus: sar(5000),
        dreams: demoDreams(),
      },
    );
    expect(Object.fromEntries(a.dreams.map((d) => [d.id, d.delayMonths]))).toEqual({
      "dr-1": 0,
      "dr-2": 5,
      "dr-3": 4,
      "dr-4": 0,
    });
    expect(a.fiveYearNetWorthImpact).toBe(sar(-45000));
  });

  it("TEST_M — صندوق دلعي: 2,000 + 900 − 650 = 2,250 now; 4,950 after 3 quiet months", () => {
    const x = fixtureExpected("TEST_M");
    const w = KIT.demoVault.dalaiWallet;
    const s = walletStatus({
      openingRollover: fromJsonHalalas(w.openingRolloverHalalas),
      monthlyAllocation: fromJsonHalalas(w.monthlyAllocationHalalas),
      spentThisMonth: w.purchases.map((p) => fromJsonHalalas(p.amountHalalas)),
    });
    expect(s.availableNow).toBe(S(x.availableNowSar));
    expect(s.after3MonthsNoSpend).toBe(S(x.after3MonthsNoSpendSar));
    expect(s.withinBudget).toBe(true);
  });

  it("TEST_N — مقارنة قراراتي: every scenario reconciles to 300k; delay-car 10y = 470,791.78", () => {
    const x = fixtureExpected("TEST_N");
    const m = KIT.demoVault.decisionMatrixPreset;
    const scenarios: DecisionScenario[] = m.scenarios.map((s) => ({
      id: s.id,
      name: s.nameAr,
      car: fromJsonHalalas(s.carHalalas),
      photo: fromJsonHalalas(s.photoHalalas),
      invest: fromJsonHalalas(s.investHalalas),
      liquidity: fromJsonHalalas(s.liquidityHalalas),
    }));
    const r = compareDecisions(
      {
        capital: fromJsonHalalas(m.capitalHalalas),
        annualNetReturn: m.annualNetReturn,
        annualCashYield: m.annualCashYield,
        stressShock: m.stressShockPct,
        car5yDepreciation: m.car5YrDepreciation,
        photoMonthlyRoi: m.photoMonthlyRoiPct,
        monthlyEssentials: sar(6000),
      },
      scenarios,
    );
    expect(r.every((s) => s.matchesBudget)).toBe(x.allScenariosMatchBudget);
    const delay = r.find((s) => s.id === "delay-car")!;
    expect(delay.wealth[10]).toBe(S(x.delayCar10YrSar));
    expect(delay.crashWealth).toBe(sar(204000));
    expect(delay.runwayMonths!.toString()).toBe("8.3");
    expect(r.find((s) => s.id === "lux-now")!.carValueAfter5y).toBe(sar(100000));
  });

  it("TEST_O — mixed Saudi/US calendars respect Fri/Sat and Sat/Sun weekends and holidays", () => {
    const x = fixtureExpected("TEST_O");
    const tadawul = kitCalendar("tadawul");
    const banks = kitCalendar("saudi_banks");
    const us = kitCalendar("us_markets");
    expect(addBusinessDays("2027-02-11", 2, tadawul)).toBe("2027-02-15"); // Thu → skips Fri/Sat
    expect(addBusinessDays("2027-07-02", 1, us)).toBe("2027-07-06"); // Fri → skips Sat/Sun + Jul 5
    // Need SAR in a Saudi bank by Tue 2027-01-05 from a US ETF sale (T+1, then 1 bank day).
    const plan = latestSubmission("2027-01-05", [
      { calendar: us, lagDays: 1, label: "US T+1" },
      { calendar: banks, lagDays: 1, label: "bank transfer" },
    ])!;
    expect(plan.tradeDate).toBe("2026-12-31");
    expect(plan.trace.steps[0]!.completes).toBe("2027-01-04"); // Jan 1 holiday + Sat/Sun
    expect(weekday(plan.trace.arrives)).not.toBe(5);
    expect(plan.trace.arrives).toBe("2027-01-05");
    expect(x.respectsBothWeekends).toBe(true);
  });

  it("TEST_P — a stale quote blocks exact unit sizing; a fresh one sizes exactly", () => {
    const x = fixtureExpected("TEST_P");
    const now = new Date("2026-12-18T12:00:00+03:00");
    const base = { budget: sar(10000), now, feeRate: "0.0015" };
    const stale = sizeOrder({
      ...base,
      quote: {
        symbol: "9403.SR",
        price: "50.10",
        currency: "SAR",
        observedAt: "2026-12-16T15:00:00+03:00",
        source: "cache",
      },
    });
    expect(stale.status === "blocked").toBe(x.unitSizingBlocked);
    const fresh = sizeOrder({
      ...base,
      quote: {
        symbol: "9403.SR",
        price: "50.10",
        currency: "SAR",
        observedAt: "2026-12-18T10:00:00+03:00",
        source: "live",
      },
    });
    expect(fresh.status).toBe("ok");
    if (fresh.status === "ok") {
      expect(fresh.units.toString()).toBe("199");
      expect(fresh.total <= sar(10000)).toBe(true);
    }
  });
});
