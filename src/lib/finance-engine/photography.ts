/** استثماري في التصوير — upgrade economics & operating P&L (workbook sheet 11 parity). */
import { D, type Dec, type DecInput } from "./decimal";
import { add, dec, mulInt, roundHalalas, sub, type Halalas } from "./money";
import { monthlyRate } from "./rates";

export interface PhotoUpgradeInput {
  use: "joy" | "business";
  newPrice: Halalas;
  oldSale: Halalas;
  lifeMonths: number;
  finalValue: Halalas;
  financeCost: Halalas;
  monthlyCosts: Halalas;
  sessionPrice: Halalas;
  sessionVariableCost: Halalas;
  bookingsConservative: number;
  bookingsOptimistic: number;
  altAnnualReturn: DecInput;
  monthlyRent: Halalas;
  usedPrice: Halalas;
}

export interface PhotoScenario {
  id: "joy" | "conservative" | "optimistic";
  sessionsPerMonth: number;
  monthlyNet: Halalas;
  paybackMonths: number | null;
  roi: Dec | null;
  npv: Halalas;
  vsAlternative: Halalas;
}

export interface PhotoUpgradeResult {
  upgradeCost: Halalas;
  contributionPerSession: Halalas;
  alternativeValue: Halalas;
  breakEvenSessions: number | null;
  usedNet: Halalas;
  rentTotal: Halalas;
  scenarios: PhotoScenario[];
  advice: "use_enjoyment_wallet" | "rent_or_wait" | "lock_old_sale_first" | "compare_warranty";
}

export function photoUpgrade(p: PhotoUpgradeInput): PhotoUpgradeResult {
  const n = p.lifeMonths;
  if (!Number.isInteger(n) || n <= 0) throw new RangeError("lifeMonths must be a positive integer");
  const upgradeCost = add(sub(p.newPrice, p.oldSale), p.financeCost);
  const contribution = sub(p.sessionPrice, p.sessionVariableCost);
  const r = monthlyRate(p.altAnnualReturn);
  const g = r.plus(1).pow(n);
  const alternativeValue = roundHalalas(
    dec(upgradeCost).times(new D(p.altAnnualReturn).plus(1).pow(n / 12)),
  );
  const lifetimeNeed = dec(upgradeCost)
    .plus(dec(mulInt(p.monthlyCosts, n)))
    .minus(dec(p.finalValue));

  const scenario = (id: PhotoScenario["id"], sessions: number): PhotoScenario => {
    const s = p.use === "business" ? sessions : 0;
    const monthlyNet = sub(mulInt(contribution, s), p.monthlyCosts);
    const m = dec(monthlyNet);
    const annuityPV = r.isZero() ? new D(n) : new D(1).minus(g.pow(-1)).div(r);
    const annuityFV = r.isZero() ? new D(n) : g.minus(1).div(r);
    return {
      id,
      sessionsPerMonth: s,
      monthlyNet,
      paybackMonths:
        monthlyNet > 0n && upgradeCost > 0n ? dec(upgradeCost).div(m).ceil().toNumber() : null,
      roi:
        upgradeCost > 0n
          ? m.times(n).plus(dec(p.finalValue)).minus(dec(upgradeCost)).div(dec(upgradeCost))
          : null,
      npv: roundHalalas(m.times(annuityPV).plus(dec(p.finalValue).div(g)).minus(dec(upgradeCost))),
      vsAlternative: roundHalalas(
        m.times(annuityFV).plus(dec(p.finalValue)).minus(dec(alternativeValue)),
      ),
    };
  };
  const scenarios = [
    scenario("joy", 0),
    scenario("conservative", p.bookingsConservative),
    scenario("optimistic", p.bookingsOptimistic),
  ];
  const conservative = scenarios[1]!;
  return {
    upgradeCost,
    contributionPerSession: contribution,
    alternativeValue,
    breakEvenSessions:
      contribution > 0n ? D.max(0, lifetimeNeed).div(dec(contribution)).ceil().toNumber() : null,
    usedNet: sub(p.usedPrice, p.oldSale),
    rentTotal: mulInt(p.monthlyRent, n),
    scenarios,
    advice:
      p.use === "joy"
        ? "use_enjoyment_wallet"
        : conservative.npv < 0n
          ? "rent_or_wait"
          : p.oldSale > 0n
            ? "lock_old_sale_first"
            : "compare_warranty",
  };
}

export interface PnLInput {
  sessionsPerMonth: number;
  sessionPrice: Halalas;
  variableCostPerSession: Halalas;
  fixedMonthly: Halalas;
}

export interface PnL {
  revenue: Halalas;
  variableCosts: Halalas;
  grossProfit: Halalas;
  fixedCosts: Halalas;
  netProfit: Halalas;
  margin: Dec | null;
}

export function operatingPnL(i: PnLInput, months = 1): PnL {
  const revenue = mulInt(i.sessionPrice, i.sessionsPerMonth * months);
  const variableCosts = mulInt(i.variableCostPerSession, i.sessionsPerMonth * months);
  const grossProfit = sub(revenue, variableCosts);
  const fixedCosts = mulInt(i.fixedMonthly, months);
  const netProfit = sub(grossProfit, fixedCosts);
  return {
    revenue,
    variableCosts,
    grossProfit,
    fixedCosts,
    netProfit,
    margin: revenue > 0n ? dec(netProfit).div(dec(revenue)) : null,
  };
}
