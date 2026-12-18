import { D, type Dec } from "./decimal";
import { add, clampZero, dec, mulInt, roundHalalas, sub, type Halalas } from "./money";
import { futureValue } from "./projection";
import { annualRate } from "./rates";

export interface GoalInput {
  target: Halalas;
  /** Cash already reserved for this goal (confirmed money only). */
  reserved: Halalas;
  plannedMonthly: Halalas;
  months: number;
  /** Required annual returns above this are flagged as unrealistic. Default 12%. */
  unrealisticAnnualReturn?: Dec | number;
}

export interface GoalPlan {
  /** Reserved + planned contributions at the deadline, with NO assumed growth. */
  fundedAtDate: Halalas;
  /** Missing amount at the deadline without growth (0 when covered). */
  gap: Halalas;
  /** Monthly saving needed without growth: (target − reserved) / months. */
  requiredMonthly: Halalas | null;
  /** Effective annual return needed to close the gap with the planned flows; null if impossible. */
  requiredAnnualReturn: Dec | null;
  unrealisticReturn: boolean;
}

/** Growth is never assumed to close a gap — it is only reported as a required return. */
export function planGoal(g: GoalInput): GoalPlan {
  if (!Number.isInteger(g.months) || g.months <= 0)
    throw new RangeError("months must be a positive integer");
  const fundedAtDate = add(g.reserved, mulInt(g.plannedMonthly, g.months));
  const gap = clampZero(sub(g.target, fundedAtDate));
  const remaining = clampZero(sub(g.target, g.reserved));
  const requiredMonthly = roundHalalas(dec(remaining).div(g.months));
  const requiredAnnualReturn = gap === 0n ? new D(0) : solveAnnualReturn(g);
  const limit = new D(g.unrealisticAnnualReturn ?? 0.12);
  return {
    fundedAtDate,
    gap,
    requiredMonthly,
    requiredAnnualReturn,
    unrealisticReturn: requiredAnnualReturn === null || requiredAnnualReturn.gt(limit),
  };
}

/** Bisection on the monthly rate so that FV(reserved, plannedMonthly) = target. */
function solveAnnualReturn(g: GoalInput): Dec | null {
  const start = dec(g.reserved);
  const monthly = dec(g.plannedMonthly);
  const target = dec(g.target);
  if (start.isZero() && monthly.isZero()) return null;
  let lo = new D(0);
  let hi = new D(1); // 100% per month is far beyond any realistic plan
  if (futureValue(start, monthly, hi, g.months).lt(target)) return null;
  for (let i = 0; i < 200; i++) {
    const mid = lo.plus(hi).div(2);
    if (futureValue(start, monthly, mid, g.months).lt(target)) lo = mid;
    else hi = mid;
  }
  return annualRate(hi);
}
