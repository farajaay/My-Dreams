/** مقارنة قراراتي — 4-scenario strategic decision matrix (workbook sheet 30 parity). */
import { D, type Dec, type DecInput } from "./decimal";
import { dec, roundHalalas, sum, type Halalas } from "./money";

export interface DecisionScenario {
  id: string;
  name: string;
  car: Halalas;
  photo: Halalas;
  invest: Halalas;
  liquidity: Halalas;
}

export interface DecisionAssumptions {
  capital: Halalas;
  annualNetReturn: DecInput;
  annualCashYield: DecInput;
  stressShock: DecInput; // e.g. -0.3
  car5yDepreciation: DecInput; // e.g. 0.5
  photoMonthlyRoi: DecInput; // e.g. 0.025
  monthlyEssentials: Halalas;
  /** Photography profit is only counted over this many months (workbook: 60). */
  photoProfitHorizonMonths?: number;
}

export const HORIZONS = [1, 3, 5, 10] as const;
export type Horizon = (typeof HORIZONS)[number];

export interface DecisionResult {
  id: string;
  name: string;
  total: Halalas;
  matchesBudget: boolean;
  budgetDifference: Halalas;
  wealth: Record<Horizon, Halalas>;
  monthlyIncomeY5: Halalas;
  monthlyIncomeY10: Halalas;
  carValueAfter5y: Halalas;
  photoProfit5y: Halalas;
  runwayMonths: Dec | null;
  crashWealth: Halalas;
}

export function compareDecisions(
  a: DecisionAssumptions,
  scenarios: readonly DecisionScenario[],
): DecisionResult[] {
  const r = new D(a.annualNetReturn);
  const roi = new D(a.photoMonthlyRoi);
  const cap = a.photoProfitHorizonMonths ?? 60;
  const grown = (s: DecisionScenario, y: number) => dec(s.invest).times(r.plus(1).pow(y));

  return scenarios.map((s) => {
    const total = sum([s.car, s.photo, s.invest, s.liquidity]);
    const wealth = {} as Record<Horizon, Halalas>;
    for (const y of HORIZONS) {
      const photoMonths = Math.min(y * 12, cap);
      wealth[y] = roundHalalas(
        grown(s, y).plus(dec(s.liquidity)).plus(dec(s.photo).times(roi).times(photoMonths)),
      );
    }
    return {
      id: s.id,
      name: s.name,
      total,
      matchesBudget: total === a.capital,
      budgetDifference: (total - a.capital) as Halalas,
      wealth,
      monthlyIncomeY5: roundHalalas(grown(s, 5).times(new D(a.annualCashYield)).div(12)),
      monthlyIncomeY10: roundHalalas(grown(s, 10).times(new D(a.annualCashYield)).div(12)),
      carValueAfter5y: roundHalalas(dec(s.car).times(new D(1).minus(new D(a.car5yDepreciation)))),
      photoProfit5y: roundHalalas(dec(s.photo).times(roi).times(Math.min(60, cap))),
      runwayMonths:
        a.monthlyEssentials > 0n
          ? dec(s.liquidity).div(dec(a.monthlyEssentials)).toDecimalPlaces(1)
          : null,
      crashWealth: roundHalalas(
        dec(s.invest).times(new D(a.stressShock).plus(1)).plus(dec(s.liquidity)),
      ),
    };
  });
}
