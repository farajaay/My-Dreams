import { sum, type Halalas } from "./money";

export type DreamCategory =
  "car" | "gold" | "photography" | "travel" | "project" | "independence" | "other";

export const DREAM_CATEGORY_AR: Record<DreamCategory, string> = {
  car: "سيارة",
  gold: "ذهب ومجوهرات",
  photography: "تصوير ومشروع إبداعي",
  travel: "سفر ومتعة",
  project: "تطوير ومشروع خاص",
  independence: "استقلال وثروة",
  other: "أخرى",
};

const AR_TO_CATEGORY = new Map(
  Object.entries(DREAM_CATEGORY_AR).map(([k, v]) => [v, k as DreamCategory]),
);

/** Map a workbook/kit Arabic category label to the canonical tag. Unknown → "other". */
export function categoryFromArabic(label: string): DreamCategory {
  return AR_TO_CATEGORY.get(label.trim()) ?? "other";
}

export interface Dream {
  id: string;
  name: string;
  priority: number;
  category: DreamCategory;
  target: Halalas;
  reserved: Halalas;
  plannedMonthly: Halalas;
  deadline: string; // ISO date
  postponable: boolean;
}

/** Totals by category TAG, never by row position (Test K). */
export function totalsByCategory(
  dreams: readonly Dream[],
): Record<DreamCategory, { target: Halalas; reserved: Halalas }> {
  const out = {} as Record<DreamCategory, { target: Halalas; reserved: Halalas }>;
  for (const c of Object.keys(DREAM_CATEGORY_AR) as DreamCategory[]) {
    const ds = dreams.filter((d) => d.category === c);
    out[c] = { target: sum(ds.map((d) => d.target)), reserved: sum(ds.map((d) => d.reserved)) };
  }
  return out;
}
