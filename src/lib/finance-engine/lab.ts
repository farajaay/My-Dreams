/**
 * Lab formulas (workbook sheets 03, 20–23): risk profile, nine buckets, strategy comparison,
 * income & independence, accelerator, stress shocks. Pure, decimal-exact; every return or shock
 * figure is an owner-editable ASSUMPTION passed in by the caller — never market data.
 */
import { D, type Dec, type DecInput } from "./decimal";
import { add, clampZero, dec, min, roundHalalas, sub, sum, ZERO, type Halalas } from "./money";
import type { Overview } from "./overview";
import { project } from "./projection";
import { monthlyRate, realReturn } from "./rates";

/* ---------- risk profile ---------- */

export type RiskBand = "conservative" | "balanced" | "growth";
const BAND_ORDER: RiskBand[] = ["conservative", "balanced", "growth"];

export interface RiskProfile {
  answered: number;
  /** Mean caution score 1 (comfortable with swings) … 5 (needs safety); null when unanswered. */
  caution: Dec | null;
  comfortBand: RiskBand | null;
  capacityBand: RiskBand;
  effective: RiskBand;
  reasons: string[];
}

/** Higher answer = more caution (every kit question's max label is the cautious one). */
export function riskProfile(
  scores: Readonly<Record<string, number>>,
  questionIds: readonly string[],
  ctx: { emergencyFull: boolean; nearestFixedDreamMonths: number | null },
): RiskProfile {
  const vals = questionIds
    .map((id) => scores[id])
    .filter((x): x is number => x !== undefined && x >= 1 && x <= 5);
  const caution = vals.length ? new D(vals.reduce((a, b) => a + b, 0)).div(vals.length) : null;
  const comfortBand: RiskBand | null =
    caution === null
      ? null
      : caution.lte("2.2")
        ? "growth"
        : caution.lte("3.4")
          ? "balanced"
          : "conservative";
  const reasons: string[] = [];
  let capacityBand: RiskBand = "growth";
  if (!ctx.emergencyFull) {
    capacityBand = "conservative";
    reasons.push("احتياطي الأمان لم يكتمل بعد — نبنيه قبل أي مخاطرة.");
  } else if (ctx.nearestFixedDreamMonths !== null && ctx.nearestFixedDreamMonths <= 24) {
    capacityBand = "balanced";
    reasons.push("لديكِ حلم بموعد ثابت خلال سنتين — ماله محجوز ولا يدخل المخاطرة.");
  }
  if (comfortBand === null) reasons.push("أجيبي عن الأسئلة السبعة لنعرف راحتكِ النفسية.");
  const effective =
    comfortBand === null
      ? "conservative"
      : BAND_ORDER[Math.min(BAND_ORDER.indexOf(comfortBand), BAND_ORDER.indexOf(capacityBand))]!;
  if (comfortBand !== null && effective !== comfortBand)
    reasons.push("القدرة تتقدّم على الرغبة: اخترنا الأحوط بين راحتكِ وقدرتكِ.");
  return { answered: vals.length, caution, comfortBand, capacityBand, effective, reasons };
}

/* ---------- nine buckets ---------- */

export type BucketKey =
  | "emergency"
  | "wallet"
  | "dreams_near"
  | "dreams_mid"
  | "dreams_far"
  | "free"
  | "invested"
  | "gold"
  | "debt";

export function nineBuckets(o: Overview, gold: Halalas | null, debt: Halalas | null) {
  const by = (lo: number, hi: number) =>
    sum(
      o.dreams.filter((d) => d.monthsLeft > lo && d.monthsLeft <= hi).map((d) => d.reservedActual),
    );
  const rows: { key: BucketKey; value: Halalas }[] = [
    { key: "emergency", value: o.emergencyHeld },
    { key: "wallet", value: o.walletHeld },
    { key: "dreams_near", value: by(-Infinity, 24) },
    { key: "dreams_mid", value: by(24, 60) },
    { key: "dreams_far", value: by(60, Infinity) },
    { key: "free", value: o.freeCash },
    { key: "invested", value: o.invested ?? ZERO },
    { key: "gold", value: gold ?? ZERO },
    { key: "debt", value: -(debt ?? ZERO) as Halalas },
  ];
  return { rows, total: sum(rows.map((r) => r.value)) };
}

/* ---------- strategy comparison ---------- */

export type AssetClass = "cash" | "sukuk" | "equity" | "gold";
export const ASSET_CLASSES: AssetClass[] = ["cash", "sukuk", "equity", "gold"];
export type Weights = Record<AssetClass, DecInput>;
export interface ClassAssumption {
  annualReturn: DecInput;
  /** Bad-year move, e.g. -0.35. */
  shock: DecInput;
  /** Annual volatility (simulation only). */
  vol: DecInput;
}

export const PRESET_WEIGHTS: Record<Exclude<RiskBand, never>, Weights> = {
  conservative: { cash: "0.5", sukuk: "0.35", equity: "0.1", gold: "0.05" },
  balanced: { cash: "0.25", sukuk: "0.35", equity: "0.3", gold: "0.1" },
  growth: { cash: "0.1", sukuk: "0.2", equity: "0.6", gold: "0.1" },
};

export function weightsValid(w: Weights): boolean {
  const vals = ASSET_CLASSES.map((c) => new D(w[c]));
  return (
    vals.every((v) => v.gte(0) && v.lte(1)) && vals.reduce((a, b) => a.plus(b), new D(0)).eq(1)
  );
}

export interface StrategyResult {
  blendedReturn: Dec;
  realReturn: Dec | null;
  badYearLoss: Halalas;
  value10y: Halalas;
  equityShare: Dec;
  fits: boolean;
}

const BAND_MAX_EQUITY: Record<RiskBand, Dec> = {
  conservative: new D("0.2"),
  balanced: new D("0.4"),
  growth: new D("0.7"),
};

export function compareStrategy(
  w: Weights,
  a: Record<AssetClass, ClassAssumption>,
  growthMoney: Halalas,
  monthly: Halalas,
  inflation: DecInput,
  band: RiskBand,
  years = 10,
): StrategyResult {
  if (!weightsValid(w)) throw new RangeError("weights must be 0..1 and sum to 1");
  const blended = ASSET_CLASSES.reduce(
    (s, c) => s.plus(new D(w[c]).times(a[c].annualReturn)),
    new D(0),
  );
  const shock = ASSET_CLASSES.reduce((s, c) => s.plus(new D(w[c]).times(a[c].shock)), new D(0));
  const p = project({
    start: growthMoney,
    monthlyContribution: monthly,
    monthlyWithdrawal: ZERO,
    annualRate: blended,
    months: years * 12,
  });
  const equityShare = new D(w.equity);
  return {
    blendedReturn: blended,
    realReturn: realReturn(blended, inflation),
    badYearLoss: roundHalalas(dec(growthMoney).times(D.min(shock, 0))),
    value10y: p.final,
    equityShare,
    fits: equityShare.lte(BAND_MAX_EQUITY[band]),
  };
}

/* ---------- allocation drift ---------- */

/**
 * Registry category → asset class. Multi-asset and income/REIT funds hold a mix the registry
 * does not break down, so they stay unclassified rather than guessed.
 */
export const CATEGORY_CLASS: Readonly<Record<string, AssetClass | null>> = {
  savings: "cash",
  money_market: "cash",
  gov_sukuk: "sukuk",
  sukuk_fund: "sukuk",
  saudi_equity: "equity",
  global_equity: "equity",
  gold: "gold",
  multi_asset: null,
  income_reit: null,
};

export interface DriftRow {
  cls: AssetClass;
  value: Halalas;
  actual: Dec;
  target: Dec;
  /** actual − target, in weight units (0.05 = 5 percentage points). */
  diff: Dec;
  status: "within" | "over" | "under";
}

/**
 * Compares the current mix by asset class with a target strategy. Education only: it reports
 * gaps, never trades. Returns null when there is nothing classified to compare.
 */
export function allocationDrift(
  values: Readonly<Record<AssetClass, Halalas>>,
  target: Weights,
  tolerance: DecInput = "0.05",
): { rows: DriftRow[]; total: Halalas; maxGap: Dec; within: boolean } | null {
  if (!weightsValid(target)) throw new RangeError("weights must be 0..1 and sum to 1");
  if (ASSET_CLASSES.some((c) => values[c] < 0n)) throw new RangeError("negative class value");
  const total = sum(ASSET_CLASSES.map((c) => values[c]));
  if (total <= 0n) return null;
  const tol = new D(tolerance);
  const rows = ASSET_CLASSES.map((cls): DriftRow => {
    const actual = dec(values[cls]).div(dec(total));
    const t = new D(target[cls]);
    const diff = actual.minus(t);
    const status = diff.abs().lte(tol) ? "within" : diff.gt(0) ? "over" : "under";
    return { cls, value: values[cls], actual, target: t, diff, status };
  });
  const maxGap = rows.reduce((m, r) => D.max(m, r.diff.abs()), new D(0));
  return { rows, total, maxGap, within: rows.every((r) => r.status === "within") };
}

/** Portfolio volatility under a zero-correlation simplification (stated in the UI). */
export function blendedVol(w: Weights, a: Record<AssetClass, ClassAssumption>): Dec {
  return ASSET_CLASSES.reduce(
    (s, c) => s.plus(new D(w[c]).times(a[c].vol).pow(2)),
    new D(0),
  ).sqrt();
}

/* ---------- income & independence ---------- */

export interface IncomeInput {
  targetMonthly: Halalas; // in today's riyals
  assumedAnnualReturn: DecInput; // nominal
  inflation: DecInput;
  currentInvested: Halalas;
  monthlyContribution: Halalas;
  years?: number; // how long the income must last (default 30)
  unrealistic?: DecInput; // default 0.12
}

export interface IncomePlan {
  real: Dec;
  unrealistic: boolean;
  requiredCapital: Halalas;
  sustainableNow: Halalas;
  coverage: Dec | null;
  monthsToGoal: number | null;
  lastsFullTerm: boolean;
}

/** All in today's riyals using the real return; growth never assumed above the owner's input. */
export function incomePlan(i: IncomeInput): IncomePlan {
  const years = i.years ?? 30;
  const n = years * 12;
  const real = realReturn(i.assumedAnnualReturn, i.inflation) ?? new D(0);
  const r = real.gt(-1) ? monthlyRate(real) : new D(0);
  const annuity = r.isZero() ? new D(n) : new D(1).minus(r.plus(1).pow(-n)).div(r);
  const requiredCapital = roundHalalas(dec(i.targetMonthly).times(annuity));
  const sustainableNow = roundHalalas(dec(i.currentInvested).div(annuity));
  let monthsToGoal: number | null = null;
  if (i.currentInvested >= requiredCapital) monthsToGoal = 0;
  else if (i.monthlyContribution > 0n || r.gt(0)) {
    let bal = dec(i.currentInvested);
    for (let m = 1; m <= 720; m++) {
      bal = bal.times(r.plus(1)).plus(dec(i.monthlyContribution));
      if (bal.gte(dec(requiredCapital))) {
        monthsToGoal = m;
        break;
      }
    }
  }
  const lasts = project({
    start: requiredCapital,
    monthlyContribution: ZERO,
    monthlyWithdrawal: i.targetMonthly,
    annualRate: real.gt(-1) ? real : 0,
    months: n,
  });
  return {
    real,
    unrealistic: new D(i.assumedAnnualReturn).gt(i.unrealistic ?? "0.12"),
    requiredCapital,
    sustainableNow,
    coverage: i.targetMonthly > 0n ? dec(sustainableNow).div(dec(i.targetMonthly)) : null,
    monthsToGoal,
    lastsFullTerm: lasts.depletionMonth === null,
  };
}

/* ---------- accelerator ---------- */

export function monthsToFund(gap: Halalas, monthly: Halalas): number | null {
  if (gap <= 0n) return 0;
  if (monthly <= 0n) return null;
  return Number((gap + monthly - 1n) / monthly);
}

export function accelerate(target: Halalas, reserved: Halalas, monthly: Halalas, extra: Halalas) {
  const gap = clampZero(sub(target, reserved));
  const before = monthsToFund(gap, monthly);
  const after = monthsToFund(gap, add(monthly, extra));
  return { gap, before, after, saved: before !== null && after !== null ? before - after : null };
}

/* ---------- stress shocks ---------- */

export interface Shock {
  id: string;
  nameAr: string;
  market: DecInput;
  gold: DecInput;
  immediateNeed: Halalas;
  monthlyIncomeDrop: Halalas;
  extraInflation: DecInput;
}

export type SourceKey = "free" | "wallet" | "dreams" | "emergency" | "invested";

export interface ShockResult {
  shock: Shock;
  netWorthBefore: Halalas | null;
  netWorthAfter: Halalas | null;
  investedAfter: Halalas;
  goldAfter: Halalas;
  drawn: { key: SourceKey; amount: Halalas }[];
  uncovered: Halalas;
  touchesEmergency: boolean;
  touchesDreams: boolean;
  needsSale: boolean;
  emergencyLeft: Halalas;
  /** Months the remaining reserve lasts if the income drop creates a monthly deficit; null = no deficit. */
  runwayMonths: number | null;
  dreamCostIncrease: Halalas;
}

export function applyShock(
  o: Overview,
  p: { gold: Halalas | null; monthlyIncome: Halalas | null; monthlySavings: Halalas | null },
  s: Shock,
): ShockResult {
  const invested = o.invested ?? ZERO;
  const gold = p.gold ?? ZERO;
  const investedAfter = roundHalalas(dec(invested).times(new D(s.market).plus(1)));
  const goldAfter = roundHalalas(dec(gold).times(new D(s.gold).plus(1)));
  const order: { key: SourceKey; avail: Halalas }[] = [
    { key: "free", avail: o.freeCash },
    { key: "wallet", avail: o.walletHeld },
    { key: "dreams", avail: o.dreamsReserved },
    { key: "emergency", avail: o.emergencyHeld },
    { key: "invested", avail: investedAfter },
  ];
  let left = s.immediateNeed;
  const drawn: ShockResult["drawn"] = [];
  for (const src of order) {
    if (left <= 0n) break;
    const take = min(left, clampZero(src.avail));
    if (take > 0n) {
      drawn.push({ key: src.key, amount: take });
      left = sub(left, take);
    }
  }
  const from = (k: SourceKey) => drawn.find((d) => d.key === k)?.amount ?? ZERO;
  const emergencyLeft = sub(o.emergencyHeld, from("emergency"));
  // Monthly surplus = savings capacity; an income drop beyond it drains the reserve.
  const surplus = p.monthlySavings ?? ZERO;
  const deficit = sub(s.monthlyIncomeDrop, surplus);
  const runwayMonths = deficit > 0n ? Number(emergencyLeft / deficit) : null;
  const openTargets = sum(o.dreams.map((d) => clampZero(sub(d.dream.target, d.reservedActual))));
  const dreamCostIncrease = roundHalalas(dec(openTargets).times(s.extraInflation));
  const delta = sub(add(investedAfter, goldAfter), add(invested, gold));
  return {
    shock: s,
    netWorthBefore: o.netWorth,
    // The whole need costs net worth: what cash cannot cover becomes a debt.
    netWorthAfter: o.netWorth === null ? null : sub(add(o.netWorth, delta), s.immediateNeed),
    investedAfter,
    goldAfter,
    drawn,
    uncovered: left,
    touchesEmergency: from("emergency") > 0n,
    touchesDreams: from("dreams") > 0n,
    needsSale: from("invested") > 0n,
    emergencyLeft,
    runwayMonths,
    dreamCostIncrease,
  };
}
