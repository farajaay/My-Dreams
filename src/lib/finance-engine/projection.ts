/**
 * Monthly projection. Order inside each month (spec §5.5):
 *   1. grow the opening balance at the effective monthly rate
 *   2. add the end-of-month contribution
 *   3. pay the end-of-month withdrawal; if the balance cannot cover it, pay what exists,
 *      record the unmet part as shortfall and mark depletion (no growth on a zero balance).
 * Balances are carried as exact Decimals (halalas) and rounded only on output.
 */
import { D, type Dec, type DecInput } from "./decimal";
import { dec, roundHalalas, type Halalas } from "./money";
import { monthlyRate } from "./rates";

export interface ProjectionInput {
  start: Halalas;
  monthlyContribution: Halalas;
  monthlyWithdrawal: Halalas;
  annualRate: DecInput;
  months: number;
}

export interface ProjectionMonth {
  month: number;
  growth: Halalas;
  withdrawalPaid: Halalas;
  shortfall: Halalas;
  closing: Halalas;
}

export interface ProjectionResult {
  path: ProjectionMonth[];
  final: Halalas;
  depletionMonth: number | null;
  totalShortfall: Halalas;
}

export function project(input: ProjectionInput): ProjectionResult {
  if (!Number.isInteger(input.months) || input.months < 0)
    throw new RangeError("months must be a non-negative integer");
  if (input.start < 0n || input.monthlyContribution < 0n || input.monthlyWithdrawal < 0n) {
    throw new RangeError("start, contribution and withdrawal must be ≥ 0");
  }
  const r = monthlyRate(input.annualRate);
  let bal: Dec = dec(input.start);
  let shortfallTotal: Dec = new D(0);
  let depletionMonth: number | null = null;
  const path: ProjectionMonth[] = [];

  for (let m = 1; m <= input.months; m++) {
    const growth = bal.gt(0) ? bal.times(r) : new D(0);
    bal = bal.plus(growth).plus(dec(input.monthlyContribution));
    const want = dec(input.monthlyWithdrawal);
    let paid = want;
    let shortfall = new D(0);
    if (bal.lt(want)) {
      paid = D.max(0, bal);
      shortfall = want.minus(paid);
      if (depletionMonth === null) depletionMonth = m;
    }
    bal = bal.minus(paid);
    shortfallTotal = shortfallTotal.plus(shortfall);
    path.push({
      month: m,
      growth: roundHalalas(growth),
      withdrawalPaid: roundHalalas(paid),
      shortfall: roundHalalas(shortfall),
      closing: roundHalalas(bal),
    });
  }
  return {
    path,
    final: roundHalalas(bal),
    depletionMonth,
    totalShortfall: roundHalalas(shortfallTotal),
  };
}

/** Future value at an effective monthly rate (Decimal, halalas), end-of-month contributions. */
export function futureValue(start: Dec, monthly: Dec, rMonthly: Dec, months: number): Dec {
  if (rMonthly.isZero()) return start.plus(monthly.times(months));
  const g = rMonthly.plus(1).pow(months);
  return start.times(g).plus(monthly.times(g.minus(1)).div(rMonthly));
}
