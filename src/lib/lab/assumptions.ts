/**
 * Owner-editable ASSUMPTIONS for the lab (labelled «افتراض تقديري» in the UI). Not market data,
 * not forecasts, not product facts. Every figure here can be changed on screen.
 */
import { KIT } from "@/lib/finance-engine/fixtures";
import type {
  AssetClass,
  BucketKey,
  ClassAssumption,
  RiskBand,
  Shock,
} from "@/lib/finance-engine/lab";
import { sar } from "@/lib/finance-engine/money";

export const DEFAULT_CLASS_ASSUMPTIONS: Record<AssetClass, ClassAssumption> = {
  cash: { annualReturn: "0.03", shock: "0", vol: "0.005" },
  sukuk: { annualReturn: "0.045", shock: "-0.05", vol: "0.04" },
  equity: { annualReturn: "0.07", shock: "-0.35", vol: "0.18" },
  gold: { annualReturn: "0.04", shock: "-0.25", vol: "0.15" },
};

export const CLASS_AR: Record<AssetClass, string> = {
  cash: "نقد وودائع",
  sukuk: "صكوك ودخل ثابت",
  equity: "أسهم وصناديق مؤشرات",
  gold: "ذهب",
};

export const BAND_AR: Record<RiskBand, string> = {
  conservative: "محافظ",
  balanced: "متوازن",
  growth: "نمو",
};

export const BUCKET_AR: Record<BucketKey, string> = {
  emergency: "احتياطي الأمان",
  wallet: "صندوق دلعي",
  dreams_near: "أحلام قريبة (حتى سنتين)",
  dreams_mid: "أحلام متوسطة (٢–٥ سنوات)",
  dreams_far: "أحلام بعيدة (أكثر من ٥ سنوات)",
  free: "نقد حر",
  invested: "استثمارات",
  gold: "ذهب",
  debt: "ديون (تُطرح)",
};

/** The kit's 15 stress shocks, converted to exact engine inputs. */
export const KIT_SHOCKS: Shock[] = KIT.stressShocks.map((s) => ({
  id: s.id,
  nameAr: s.nameAr,
  market: String(s.marketChangePct),
  gold: String(s.goldChangePct),
  immediateNeed: sar(String(s.immediateCashNeedSar)),
  monthlyIncomeDrop: sar(String(s.monthlyIncomeDropSar)),
  extraInflation: String(s.extraInflationPct),
}));
