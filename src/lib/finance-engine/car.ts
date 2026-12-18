/** سيارتي الفاخرة — 2-year car plan and 3/5-year total cost of ownership (workbook sheet 09 parity). */
import { D, type Dec, type DecInput } from "./decimal";
import { add, clampZero, dec, mulInt, roundHalalas, sub, sum, type Halalas } from "./money";
import { planGoal } from "./goals";

export interface CarInput {
  price: Halalas;
  annualInflation: DecInput;
  saved: Halalas;
  monthly: Halalas;
  insurance: Halalas;
  registration: Halalas;
  maintenance: Halalas;
  tires: Halalas;
  fuel: Halalas;
  warranty: Halalas;
  resale3y: Halalas;
  resale5y: Halalas;
  /** Total of a financing offer including down payment; 0 = no offer yet. */
  financingTotal: Halalas;
  months?: number; // default 24
}

export interface CarPlan {
  futurePrice: Halalas;
  cashAtDeadline: Halalas;
  gap: Halalas;
  requiredMonthly: Halalas;
  todayEquivalentBudget: Halalas;
  requiredAnnualReturn: Dec | null;
  unrealisticReturn: boolean;
  annualRunning: Halalas;
  monthlyRunning: Halalas;
  tco3y: Halalas;
  tco5y: Halalas;
  depreciation5y: Halalas;
  financingExtra: Halalas | null;
  monthsAtFixedPrice: number | null;
  milestones: { month: number; saved: Halalas; remaining: Halalas }[];
}

export function planCar(c: CarInput): CarPlan {
  const months = c.months ?? 24;
  const growth = new D(c.annualInflation).plus(1).pow(months / 12);
  const futurePrice = roundHalalas(dec(c.price).times(growth));
  const goal = planGoal({
    target: futurePrice,
    reserved: c.saved,
    plannedMonthly: c.monthly,
    months,
  });
  const annualRunning = sum([
    c.insurance,
    c.registration,
    c.maintenance,
    c.tires,
    c.fuel,
    c.warranty,
  ]);
  const fixedTarget = clampZero(sub(futurePrice, c.saved));
  return {
    futurePrice,
    cashAtDeadline: goal.fundedAtDate,
    gap: goal.gap,
    requiredMonthly: goal.requiredMonthly ?? fixedTarget,
    todayEquivalentBudget: roundHalalas(dec(goal.fundedAtDate).div(growth)),
    requiredAnnualReturn: goal.requiredAnnualReturn,
    unrealisticReturn: goal.gap > 0n && goal.unrealisticReturn,
    annualRunning,
    monthlyRunning: roundHalalas(dec(annualRunning).div(12)),
    tco3y: sub(add(c.price, mulInt(annualRunning, 3)), c.resale3y),
    tco5y: sub(add(c.price, mulInt(annualRunning, 5)), c.resale5y),
    depreciation5y: sub(c.price, c.resale5y),
    financingExtra: c.financingTotal > 0n ? sub(c.financingTotal, c.price) : null,
    monthsAtFixedPrice:
      fixedTarget === 0n
        ? 0
        : c.monthly > 0n
          ? dec(fixedTarget).div(dec(c.monthly)).ceil().toNumber()
          : null,
    milestones: [6, 12, 18, 24].map((m) => {
      const saved = add(c.saved, mulInt(c.monthly, m));
      return { month: m, saved, remaining: clampZero(sub(futurePrice, saved)) };
    }),
  };
}
