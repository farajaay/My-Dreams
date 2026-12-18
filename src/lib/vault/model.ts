/** Vault document: everything one vault knows. Stored as a single versioned record per vault. */
import { KIT, demoDreams } from "@/lib/finance-engine/fixtures";
import { fromJsonHalalas, type Halalas } from "@/lib/finance-engine/money";
import type { OverviewDream, OverviewProfile } from "@/lib/finance-engine/overview";
import type { VaultId } from "@/lib/prefs/store";

export interface WalletPurchase {
  id: string;
  date: string;
  item: string;
  category: string;
  amount: Halalas;
  note?: string;
}

export interface VaultProfile extends OverviewProfile {
  displayName: string | null;
  openingDate: string | null;
  monthlyIncome: Halalas | null;
  annualInflation: string;
}

export interface VaultDoc {
  schema: 1;
  vaultId: VaultId;
  revision: number;
  updatedAt: string;
  onboarding: { step: number; completedAt: string | null };
  profile: VaultProfile;
  dreams: OverviewDream[];
  wallet: { startMonth: string; openingRollover: Halalas; purchases: WalletPurchase[] } | null;
  personality: Record<string, number>;
}

export function emptyProfile(): VaultProfile {
  return {
    displayName: null,
    openingDate: null,
    confirmedCash: null,
    investments: null,
    gold: null,
    debt: null,
    monthlyIncome: null,
    monthlyEssentials: null,
    monthlyCommitments: null,
    emergencyMonths: null,
    monthlySavings: null,
    monthlyEnjoyment: null,
    assumedAnnualReturn: "0.04",
    annualInflation: "0.02",
  };
}

export function emptyVault(id: VaultId, now: string): VaultDoc {
  return {
    schema: 1,
    vaultId: id,
    revision: 0,
    updatedAt: now,
    onboarding: { step: 1, completedAt: null },
    profile: emptyProfile(),
    dreams: [],
    wallet: null,
    personality: {},
  };
}

/** Synthetic demo vault («سارة», fictional) built from the starter-kit JSON. */
export function demoVault(now: string): VaultDoc {
  const p = KIT.demoVault.profile;
  const w = KIT.demoVault.dalaiWallet;
  const H = fromJsonHalalas;
  return {
    schema: 1,
    vaultId: "demo",
    revision: 0,
    updatedAt: now,
    onboarding: { step: 6, completedAt: p.openingDate },
    profile: {
      displayName: p.displayNameAr,
      openingDate: p.openingDate,
      confirmedCash: H(p.confirmedTotalCashHalalas),
      investments: H(p.existingInvestmentsHalalas),
      gold: H(p.existingGoldHalalas),
      debt: H(p.existingDebtHalalas),
      monthlyIncome: H(
        p.fixedMonthlyIncomeHalalas +
          p.irregularMonthlyIncomeHalalas +
          p.photographyNetMonthlyHalalas,
      ),
      monthlyEssentials: H(p.monthlyEssentialsHalalas),
      monthlyCommitments: H(p.monthlyCommitmentsHalalas),
      emergencyMonths: p.emergencyMonthsTarget,
      monthlySavings: H(p.monthlySavingsCapHalalas),
      monthlyEnjoyment: H(p.monthlyDalaiBudgetHalalas),
      assumedAnnualReturn: "0.04",
      annualInflation: String(p.annualInflationAssumed),
    },
    dreams: demoDreams().map((d) => ({ ...d, achievedAt: null })),
    wallet: {
      startMonth: "2026-12",
      openingRollover: H(w.openingRolloverHalalas),
      purchases: w.purchases.map((x) => ({
        id: x.id,
        date: x.date,
        item: x.itemAr,
        category: x.categoryAr,
        amount: H(x.amountHalalas),
        note: x.noteAr,
      })),
    },
    personality: Object.fromEntries(KIT.behavioralRiskQuestions.map((q) => [q.id, q.demoScore])),
  };
}
