/**
 * SYNTHETIC demo vault («تجربة خيالية»). Every figure is fictional and for illustration only.
 * It never mixes with the personal vault.
 */
import { sar, type Halalas } from "@/lib/finance-engine/money";

export type DreamCategory =
  "car" | "gold" | "photography" | "travel" | "project" | "independence" | "other";

export interface DemoDream {
  id: string;
  name: string;
  category: DreamCategory;
  funded: Halalas;
  target: Halalas;
  dueLabel: string;
}

export interface VaultSnapshot {
  kind: "demo";
  asOf: string; // ISO date, Asia/Riyadh
  buckets: {
    invested: Halalas; // صكوك، أسهم، صناديق مرابحة
    emergencyReserve: Halalas;
    enjoymentWallet: Halalas;
    goldAndJewelry: Halalas;
  };
  essentialMonthlyExpenses: Halalas;
  priorMonthNetWorth: Halalas;
  dreams: DemoDream[];
}

export const DEMO_VAULT: VaultSnapshot = {
  kind: "demo",
  asOf: "2026-12-18",
  buckets: {
    invested: sar("280000"),
    emergencyReserve: sar("60000"),
    enjoymentWallet: sar("35000"),
    goldAndJewelry: sar("50000"),
  },
  essentialMonthlyExpenses: sar("10000"),
  priorMonthNetWorth: sar("407870"),
  dreams: [
    {
      id: "d-car",
      name: "سيارتي الفاخرة",
      category: "car",
      funded: sar("170000"),
      target: sar("250000"),
      dueLabel: "بعد ١٨ شهراً",
    },
    {
      id: "d-gold",
      name: "ذهبي ومجوهراتي",
      category: "gold",
      funded: sar("42500"),
      target: sar("50000"),
      dueLabel: "بعد ٣ أشهر",
    },
    {
      id: "d-cam",
      name: "كاميرتي ومعدات التصوير",
      category: "photography",
      funded: sar("18000"),
      target: sar("40000"),
      dueLabel: "بعد ٦ أشهر",
    },
    {
      id: "d-trip",
      name: "سفرتي القادمة",
      category: "travel",
      funded: sar("22500"),
      target: sar("25000"),
      dueLabel: "الشهر القادم",
    },
  ],
};

export const CATEGORY_LABELS: Record<DreamCategory, string> = {
  car: "سيارة",
  gold: "ذهب ومجوهرات",
  photography: "تصوير ومشروع إبداعي",
  travel: "سفر ومتعة",
  project: "تطوير ومشروع خاص",
  independence: "استقلال وثروة",
  other: "أخرى",
};
