/** Vault document: everything one vault knows. Stored as a single versioned record per vault. */
import {
  DEMO_LEDGER_OPENING,
  KIT,
  demoDreams,
  demoLedgerEvents,
} from "@/lib/finance-engine/fixtures";
import type { LedgerEvent } from "@/lib/finance-engine/ledger";
import type { Quote } from "@/lib/finance-engine/quotes";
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

export type StoredEvent = LedgerEvent & { note?: string; createdAt: string };

export interface StoredQuote extends Quote {
  kind: "live" | "manual";
}

export interface LinkCheck {
  checkedAt: string;
  result: "ok" | "broken" | "changed";
}

export interface VaultDoc {
  schema: 2;
  vaultId: VaultId;
  revision: number;
  updatedAt: string;
  onboarding: { step: number; completedAt: string | null };
  profile: VaultProfile;
  dreams: OverviewDream[];
  wallet: { startMonth: string; openingRollover: Halalas; purchases: WalletPurchase[] } | null;
  personality: Record<string, number>;
  /** Investment-account ledger (append-only; corrections are reversal events). */
  ledger: { opening: Halalas; events: StoredEvent[] };
  quotes: Record<string, StoredQuote>;
  linkChecks: Record<string, LinkCheck>;
  /** Completion dates (Riyadh day) for academy lessons and first-year journey months. */
  learning: { lessons: Record<string, string>; journey: Record<string, string> };
}

/** Brings any stored document up to the current schema without touching existing data. */
export function normalizeVault(
  doc: Omit<VaultDoc, "schema" | "ledger" | "quotes" | "linkChecks"> &
    Partial<Pick<VaultDoc, "ledger" | "quotes" | "linkChecks">> & { schema: number },
): VaultDoc {
  return {
    ...doc,
    schema: 2,
    ledger: doc.ledger ?? { opening: 0n as Halalas, events: [] },
    quotes: doc.quotes ?? {},
    linkChecks: doc.linkChecks ?? {},
    learning: doc.learning ?? { lessons: {}, journey: {} },
  };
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
    schema: 2,
    vaultId: id,
    revision: 0,
    updatedAt: now,
    onboarding: { step: 1, completedAt: null },
    profile: emptyProfile(),
    dreams: [],
    wallet: null,
    personality: {},
    ledger: { opening: 0n as Halalas, events: [] },
    quotes: {},
    linkChecks: {},
    learning: { lessons: {}, journey: {} },
  };
}

/** Synthetic demo vault («سارة», fictional) built from the starter-kit JSON. */
export function demoVault(now: string): VaultDoc {
  const p = KIT.demoVault.profile;
  const w = KIT.demoVault.dalaiWallet;
  const H = fromJsonHalalas;
  return {
    schema: 2,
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
    ledger: {
      opening: DEMO_LEDGER_OPENING,
      events: demoLedgerEvents().map((e) => ({ ...e, createdAt: `${e.date}T12:00:00.000Z` })),
    },
    quotes: {
      "9403.SR": {
        symbol: "9403.SR",
        price: "54",
        currency: "SAR",
        observedAt: "2026-10-19T12:00:00.000Z",
        source: "سعر تجريبي من الملف الخيالي",
        kind: "manual",
      },
    },
    linkChecks: {},
    learning: { lessons: {}, journey: {} },
  };
}
