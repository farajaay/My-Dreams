import type Decimal from "decimal.js";
import type { VaultSnapshot } from "@/data/demo-vault";
import { changeRatio, monthsCovered, shareOf, sum, type Halalas } from "./money";

export interface DashboardSummary {
  netWorth: Halalas;
  invested: Halalas;
  emergencyReserve: Halalas;
  enjoymentWallet: Halalas;
  monthChange: Decimal | null;
  reserveMonths: number | null;
  dreams: { id: string; progress: Decimal | null }[];
}

/**
 * Net worth = sum of mutually exclusive buckets (no double counting:
 * dream reservations live INSIDE buckets, so they are not added again).
 */
export function summarize(v: VaultSnapshot): DashboardSummary {
  const b = v.buckets;
  const netWorth = sum([b.invested, b.emergencyReserve, b.enjoymentWallet, b.goldAndJewelry]);
  return {
    netWorth,
    invested: b.invested,
    emergencyReserve: b.emergencyReserve,
    enjoymentWallet: b.enjoymentWallet,
    monthChange: changeRatio(v.priorMonthNetWorth, netWorth),
    reserveMonths: monthsCovered(b.emergencyReserve, v.essentialMonthlyExpenses),
    dreams: v.dreams.map((d) => ({ id: d.id, progress: shareOf(d.funded, d.target) })),
  };
}
