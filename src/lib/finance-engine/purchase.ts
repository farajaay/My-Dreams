/**
 * هل أقدر أشتريها؟ — cascading purchase impact (workbook sheet 07 parity, with safer guards).
 * Cash order of use: free cash → dream reservations (LOWEST priority first) → emergency reserve.
 */
import { D, type DecInput } from "./decimal";
import {
  add,
  clampZero,
  dec,
  max,
  min,
  mulInt,
  neg,
  roundHalalas,
  sub,
  sum,
  ZERO,
  type Halalas,
} from "./money";
import type { Dream } from "./dreams";

export interface PurchaseInput {
  price: Halalas;
  /** 0 = pay cash. */
  financingMonths: number;
  downPayment: Halalas;
  financingCost: Halalas;
  monthlyOwnershipCost: Halalas;
  resaleAfter5y: Halalas;
  alternativeAnnualReturn: DecInput;
  incomeYield: DecInput;
}

export interface Household {
  confirmedCash: Halalas;
  /** Optional ceiling on cash she is willing to use. */
  cashCap?: Halalas;
  emergencyReserveTarget: Halalas;
  /** Monthly amount left after essentials, commitments and planned dream savings. */
  monthlySurplus: Halalas;
  dreams: readonly Dream[];
}

export interface DreamImpact {
  id: string;
  name: string;
  priority: number;
  gapBefore: Halalas;
  takenFromReservation: Halalas;
  gapAfter: Halalas;
  /** Months of delay; null when the dream can no longer be funded by its monthly plan. */
  delayMonths: number | null;
}

export interface PurchaseAssessment {
  immediateNeed: Halalas;
  monthlyCost: Halalas;
  freeBudget: Halalas;
  takenFromReservations: Halalas;
  takenFromEmergency: Halalas;
  uncovered: Halalas;
  emergencyAfter: Halalas;
  reserveSafe: boolean;
  monthlyExcessOverSurplus: Halalas;
  monthlyIncomeReduction: Halalas;
  fiveYearNetWorthImpact: Halalas;
  dreams: DreamImpact[];
  verdict: "affordable" | "affordable_with_delays" | "risks_emergency_reserve" | "not_affordable";
}

const ONE_SAR = 100n;

export function assessPurchase(p: PurchaseInput, h: Household): PurchaseAssessment {
  if (p.price <= 0n) throw new RangeError("price must be positive");
  const financed = p.financingMonths > 0;
  if (financed && p.downPayment > p.price) throw new RangeError("down payment exceeds price");

  const immediateNeed = financed ? p.downPayment : p.price;
  const installment = financed
    ? roundHalalas(dec(p.price - p.downPayment + p.financingCost).div(p.financingMonths))
    : ZERO;
  const monthlyCost = add(p.monthlyOwnershipCost, installment);

  const reservedTotal = sum(h.dreams.map((d) => d.reserved));
  const unreserved = clampZero(sub(h.confirmedCash, reservedTotal));
  const emergencyHeld = min(h.emergencyReserveTarget, unreserved);
  let freeBudget = clampZero(sub(unreserved, emergencyHeld));
  if (h.cashCap !== undefined) freeBudget = min(freeBudget, h.cashCap);

  let need = clampZero(sub(immediateNeed, freeBudget));
  const takenFromReservations = min(need, reservedTotal);
  need = sub(need, takenFromReservations);
  const takenFromEmergency = min(need, emergencyHeld);
  const uncovered = sub(need, takenFromEmergency);
  const emergencyAfter = sub(emergencyHeld, takenFromEmergency);

  // Raid reservations from the lowest priority upward.
  const byLowest = [...h.dreams].sort((a, b) => b.priority - a.priority);
  let toTake = takenFromReservations;
  const taken = new Map<string, Halalas>();
  for (const d of byLowest) {
    const t = min(d.reserved, toTake);
    taken.set(d.id, t);
    toTake = sub(toTake, t);
  }

  const excess = clampZero(sub(monthlyCost, h.monthlySurplus));
  const dreams = [...h.dreams]
    .sort((a, b) => a.priority - b.priority)
    .map((d): DreamImpact => {
      const t = taken.get(d.id) ?? ZERO;
      const gapBefore = clampZero(sub(d.target, d.reserved));
      const gapAfter = add(gapBefore, t);
      let delayMonths: number | null = 0;
      if (d.target > 0n && gapAfter > 0n) {
        if (d.plannedMonthly <= 0n) delayMonths = t > 0n ? null : 0;
        else {
          let months = dec(t).div(dec(d.plannedMonthly)).ceil().toNumber();
          if (excess > 0n && gapBefore > 0n) {
            const reduced = sub(d.plannedMonthly, excess);
            if (reduced < ONE_SAR) delayMonths = null;
            else {
              const extra = D.max(
                0,
                dec(gapBefore)
                  .div(dec(reduced))
                  .minus(dec(gapBefore).div(dec(d.plannedMonthly))),
              );
              months += extra.ceil().toNumber();
            }
          }
          if (delayMonths !== null) delayMonths = months;
        }
      }
      return {
        id: d.id,
        name: d.name,
        priority: d.priority,
        gapBefore,
        takenFromReservation: t,
        gapAfter,
        delayMonths,
      };
    });

  const growthLost = dec(immediateNeed).times(
    new D(p.alternativeAnnualReturn).plus(1).pow(5).minus(1),
  );
  // At month 60, count payments made plus the remaining contractual liability.
  // Use the exact total once, without multiplying a rounded monthly installment.
  const financingTotal = financed ? p.price - p.downPayment + p.financingCost : 0n;
  const fiveYearNetWorthImpact = neg(
    roundHalalas(
      dec(immediateNeed)
        .plus(growthLost)
        .plus(dec(financingTotal))
        .plus(dec(mulInt(p.monthlyOwnershipCost, 60)))
        .minus(dec(p.resaleAfter5y)),
    ),
  );
  const monthlyIncomeReduction = neg(
    roundHalalas(
      dec(p.price + p.financingCost)
        .times(new D(p.incomeYield))
        .div(12),
    ),
  );

  const anyDelay = dreams.some((d) => d.delayMonths !== 0);
  const verdict =
    uncovered > 0n || excess > 0n
      ? "not_affordable"
      : takenFromEmergency > 0n
        ? "risks_emergency_reserve"
        : anyDelay
          ? "affordable_with_delays"
          : "affordable";

  return {
    immediateNeed,
    monthlyCost,
    freeBudget,
    takenFromReservations,
    takenFromEmergency,
    uncovered,
    emergencyAfter: max(emergencyAfter, ZERO),
    reserveSafe: takenFromEmergency === 0n && emergencyHeld >= h.emergencyReserveTarget,
    monthlyExcessOverSurplus: excess,
    monthlyIncomeReduction,
    fiveYearNetWorthImpact,
    dreams,
    verdict,
  };
}
