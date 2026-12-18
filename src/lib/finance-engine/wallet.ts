/** صندوق دلعي — guilt-free enjoyment envelope, isolated from reserves and dreams. */
import { D, type Dec } from "./decimal";
import { add, clampZero, dec, mulInt, sub, sum, type Halalas } from "./money";

export interface WalletInput {
  openingRollover: Halalas;
  monthlyAllocation: Halalas;
  spentThisMonth: readonly Halalas[];
}

export interface WalletStatus {
  spent: Halalas;
  availableNow: Halalas;
  after3MonthsNoSpend: Halalas;
  after6MonthsNoSpend: Halalas;
  withinBudget: boolean;
  /** Overspend is reported, never silently taken from reserves or dreams. */
  overspend: Halalas;
}

export function walletStatus(w: WalletInput): WalletStatus {
  const spent = sum(w.spentThisMonth);
  const pool = add(w.openingRollover, w.monthlyAllocation);
  const availableNow = clampZero(sub(pool, spent));
  return {
    spent,
    availableNow,
    after3MonthsNoSpend: add(availableNow, mulInt(w.monthlyAllocation, 3)),
    after6MonthsNoSpend: add(availableNow, mulInt(w.monthlyAllocation, 6)),
    withinBudget: spent <= pool,
    overspend: clampZero(sub(spent, pool)),
  };
}

export interface RolloverRow {
  month: number;
  opening: Halalas;
  allocation: Halalas;
  spent: Halalas;
  closing: Halalas;
  spendRatio: Dec;
  balanced: boolean;
}

/** 12-month (or any length) automatic rollover schedule. */
export function rolloverSchedule(
  openingRollover: Halalas,
  monthlyAllocation: Halalas,
  monthlySpend: readonly Halalas[],
): RolloverRow[] {
  let opening = openingRollover;
  return monthlySpend.map((spent, i) => {
    const pool = add(opening, monthlyAllocation);
    const closing = clampZero(sub(pool, spent));
    const row: RolloverRow = {
      month: i + 1,
      opening,
      allocation: monthlyAllocation,
      spent,
      closing,
      spendRatio: pool > 0n ? dec(spent).div(dec(pool)) : new D(0),
      balanced: spent <= pool,
    };
    opening = closing;
    return row;
  });
}
