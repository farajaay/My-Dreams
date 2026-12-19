import { describe, expect, it } from "vitest";
import { demoVault } from "@/lib/vault/model";
import { KIT } from "./fixtures";
import {
  accelerate,
  allocationDrift,
  applyShock,
  compareStrategy,
  incomePlan,
  nineBuckets,
  PRESET_WEIGHTS,
  riskProfile,
  type ClassAssumption,
} from "./lab";
import { sar, ZERO } from "./money";
import { buildOverview } from "./overview";
import { simulate } from "./simulation";

const doc = demoVault("2026-12-18T09:00:00.000Z");
const o = buildOverview({
  asOf: "2026-12-18",
  profile: doc.profile,
  dreams: doc.dreams,
  wallet: doc.wallet,
});
const Q = KIT.behavioralRiskQuestions.map((q) => q.id);

describe("riskProfile", () => {
  it("puts capacity before comfort", () => {
    const r = riskProfile(doc.personality, Q, {
      emergencyFull: false,
      nearestFixedDreamMonths: null,
    });
    expect(r.answered).toBe(7);
    expect(r.caution?.toString()).toBe("3");
    expect(r.comfortBand).toBe("balanced");
    expect(r.effective).toBe("conservative");
    const free = riskProfile(doc.personality, Q, {
      emergencyFull: true,
      nearestFixedDreamMonths: 60,
    });
    expect(free.effective).toBe("balanced");
    expect(
      riskProfile({}, Q, { emergencyFull: true, nearestFixedDreamMonths: null }).effective,
    ).toBe("conservative");
  });
});

describe("nineBuckets", () => {
  it("adds up to net worth exactly (no double counting)", () => {
    const b = nineBuckets(o, doc.profile.gold, doc.profile.debt);
    expect(b.rows).toHaveLength(9);
    expect(b.total).toBe(o.netWorth);
  });
});

const A: Record<"cash" | "sukuk" | "equity" | "gold", ClassAssumption> = {
  cash: { annualReturn: "0", shock: "0", vol: "0" },
  sukuk: { annualReturn: "0", shock: "-0.05", vol: "0.04" },
  equity: { annualReturn: "0", shock: "-0.35", vol: "0.18" },
  gold: { annualReturn: "0", shock: "-0.25", vol: "0.15" },
};

describe("compareStrategy", () => {
  it("never assumes growth beyond the inputs and checks equity against the band", () => {
    const r = compareStrategy(
      PRESET_WEIGHTS.growth,
      A,
      sar(10000),
      sar(100),
      "0.02",
      "conservative",
    );
    expect(r.value10y).toBe(sar(22000));
    expect(r.fits).toBe(false);
    expect(r.badYearLoss).toBe(sar(-2450)); // 10k × (0.2×-0.05 + 0.6×-0.35 + 0.1×-0.25)
    expect(() =>
      compareStrategy(
        { cash: "0.5", sukuk: "0", equity: "0", gold: "0" },
        A,
        sar(1),
        ZERO,
        "0",
        "growth",
      ),
    ).toThrow(RangeError);
  });
});

describe("incomePlan", () => {
  it("at zero real return needs target × months and flags >12% assumptions", () => {
    const p = incomePlan({
      targetMonthly: sar(1000),
      assumedAnnualReturn: "0.02",
      inflation: "0.02",
      currentInvested: sar(36000),
      monthlyContribution: sar(1000),
      years: 30,
    });
    expect(p.real.toString()).toBe("0");
    expect(p.requiredCapital).toBe(sar(360000));
    expect(p.sustainableNow).toBe(sar(100));
    expect(p.monthsToGoal).toBe(324);
    expect(p.lastsFullTerm).toBe(true);
    expect(
      incomePlan({
        targetMonthly: sar(1),
        assumedAnnualReturn: "0.15",
        inflation: "0",
        currentInvested: ZERO,
        monthlyContribution: ZERO,
      }).unrealistic,
    ).toBe(true);
  });
});

describe("accelerate", () => {
  it("counts months saved by an extra monthly amount", () => {
    expect(accelerate(sar(10500), sar(500), sar(500), sar(500))).toEqual({
      gap: sar(10000),
      before: 20,
      after: 10,
      saved: 10,
    });
    expect(accelerate(sar(100), ZERO, ZERO, ZERO).before).toBeNull();
  });
});

describe("applyShock", () => {
  const p = {
    gold: doc.profile.gold,
    monthlyIncome: doc.profile.monthlyIncome,
    monthlySavings: doc.profile.monthlySavings,
  };
  it("takes cash in order: free → wallet → dreams → emergency → investments", () => {
    const r = applyShock(o, p, {
      id: "x",
      nameAr: "x",
      market: "-0.3",
      gold: "0",
      immediateNeed: sar(60000),
      monthlyIncomeDrop: ZERO,
      extraInflation: "0",
    });
    expect(r.drawn.map((d) => d.key)).toEqual(["free", "wallet", "dreams"]);
    expect(r.touchesDreams).toBe(true);
    expect(r.touchesEmergency).toBe(false);
    expect(r.netWorthAfter).toBe(sar(120000 - 4500 - 60000));
  });
  it("reports runway when income loss exceeds the saving margin", () => {
    const r = applyShock(o, p, {
      id: "y",
      nameAr: "y",
      market: "0",
      gold: "0",
      immediateNeed: ZERO,
      monthlyIncomeDrop: sar(100000),
      extraInflation: "0",
    });
    expect(r.runwayMonths).not.toBeNull();
    expect(r.drawn).toEqual([]);
  });
});

describe("simulate", () => {
  it("is deterministic per seed, ordered, and exact with zero volatility", () => {
    const base = {
      startSar: 10000,
      monthlySar: 100,
      annualReturn: 0.05,
      annualVol: 0.12,
      years: 5,
      runs: 500,
      seed: 7,
      targetSar: 15000,
    };
    expect(simulate(base)).toEqual(simulate(base));
    const r = simulate(base);
    expect(r.finalP10).toBeLessThanOrEqual(r.finalP50);
    expect(r.finalP50).toBeLessThanOrEqual(r.finalP90);
    const flat = simulate({ ...base, annualReturn: 0, annualVol: 0, runs: 3 });
    expect(flat.finalP50).toBeCloseTo(16000, 6);
    expect(flat.probLoss).toBe(0);
  });
});

describe("allocationDrift", () => {
  const v = (cash: string, sukuk: string, equity: string, gold: string) => ({
    cash: sar(cash),
    sukuk: sar(sukuk),
    equity: sar(equity),
    gold: sar(gold),
  });

  it("measures each class against the plan, within a tolerance", () => {
    const r = allocationDrift(v("100", "300", "500", "100"), PRESET_WEIGHTS.balanced, "0.05")!;
    expect(r.total).toBe(sar("1000"));
    const by = Object.fromEntries(r.rows.map((x) => [x.cls, x]));
    expect(by.cash!.gap.toString()).toBe("-0.15");
    expect(by.cash!.status).toBe("under");
    expect(by.cash!.toTarget).toBe(sar("150"));
    expect(by.equity!.status).toBe("over");
    expect(by.equity!.toTarget).toBe(sar("-200"));
    expect(by.sukuk!.status).toBe("within");
    expect(by.gold!.status).toBe("within");
    expect(r.maxGap.toString()).toBe("0.2");
    expect(r.onPlan).toBe(false);
    // The moves back to plan net to zero: drift reshuffles, it never adds money.
    expect(r.rows.reduce((s, x) => s + x.toTarget, 0n)).toBe(0n);
  });

  it("is on plan when every gap fits the tolerance, edges included", () => {
    const r = allocationDrift(v("200", "400", "300", "100"), PRESET_WEIGHTS.balanced, "0.05")!;
    expect(r.onPlan).toBe(true);
  });

  it("returns null with nothing classified and rejects bad input", () => {
    expect(allocationDrift(v("0", "0", "0", "0"), PRESET_WEIGHTS.growth, "0.05")).toBeNull();
    expect(() =>
      allocationDrift(
        v("1", "0", "0", "0"),
        { cash: "1", sukuk: "1", equity: "0", gold: "0" },
        "0",
      ),
    ).toThrow(RangeError);
    expect(() => allocationDrift(v("1", "0", "0", "0"), PRESET_WEIGHTS.growth, "-0.01")).toThrow(
      RangeError,
    );
  });
});
