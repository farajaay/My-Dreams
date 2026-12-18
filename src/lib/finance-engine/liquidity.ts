import type { DecInput } from "./decimal";
import { D } from "./decimal";
import { clampZero, dec, max, roundHalalas, sub, sum, ZERO, type Halalas } from "./money";

export interface StressInput {
  invested: Halalas;
  cash: Halalas;
  marketChange: DecInput; // e.g. -0.3
  immediateNeed: Halalas;
}

export interface StressResult {
  postShockInvested: Halalas;
  /** Economic net worth after the shock and the need (may rely on selling investments). */
  economicNetAfterNeed: Halalas;
  /** Cash missing TODAY, before any sale and settlement. */
  immediateLiquidityDeficit: Halalas;
}

export function stressLiquidity(s: StressInput): StressResult {
  const postShockInvested = roundHalalas(dec(s.invested).times(new D(s.marketChange).plus(1)));
  return {
    postShockInvested,
    economicNetAfterNeed: sub(sum([postShockInvested, s.cash]), s.immediateNeed),
    immediateLiquidityDeficit: clampZero(sub(s.immediateNeed, s.cash)),
  };
}

export interface CashSource {
  id: string;
  /** Net settled amount available from this source after fees/taxes. */
  settledNet: Halalas;
}

export interface CoverageResult {
  singleSourceCovers: boolean;
  bestSingleSource: string | null;
  combinedCovers: boolean;
  gap: Halalas;
}

export function coverWithdrawal(request: Halalas, sources: readonly CashSource[]): CoverageResult {
  const covering = sources
    .filter((s) => s.settledNet >= request)
    .sort((a, b) => (a.settledNet < b.settledNet ? -1 : 1));
  const total = sum(sources.map((s) => max(s.settledNet, ZERO)));
  return {
    singleSourceCovers: covering.length > 0,
    bestSingleSource: covering[0]?.id ?? null,
    combinedCovers: total >= request,
    gap: clampZero(sub(request, total)),
  };
}
