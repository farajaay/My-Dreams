/**
 * «أي أداة تناسب حلمي؟» — educational ranking of registry products (adapted from the kit's wizard).
 * Hard guardrails run before scoring; every point awarded carries a visible reason. Not advice.
 */
export type Horizon = "under_1y" | "1_2y" | "3_5y" | "5y_plus";
export interface WizardAnswers {
  horizon: Horizon;
  flexibility: "rigid" | "flexible";
  goal: "protection" | "income" | "growth" | "diversification";
  preference: "saudi_only" | "global_ok" | "gold_focus";
}

export interface WizardProduct {
  id: string;
  category: string;
  region: string;
  currency: string;
  riskLevel: number;
  allowsRigidDeadline: boolean;
  suitableHorizons: readonly string[];
  goalsFit: readonly string[];
  settlementDays: number;
}

export type FitBadge = "ملاءمة عالية جداً" | "خيار مناسب للدراسة" | "للتنويع الثانوي";

export interface Match<P extends WizardProduct> {
  product: P;
  score: number;
  badge: FitBadge;
  reasons: string[];
}

export interface Excluded<P extends WizardProduct> {
  product: P;
  why: string;
}

export function rankProducts<P extends WizardProduct>(
  products: readonly P[],
  a: WizardAnswers,
  limit = 6,
): { matches: Match<P>[]; excluded: Excluded<P>[]; guarded: boolean } {
  const guarded = a.flexibility === "rigid" || a.horizon === "under_1y";
  const matches: Match<P>[] = [];
  const excluded: Excluded<P>[] = [];
  for (const p of products) {
    if (guarded && !p.allowsRigidDeadline) {
      excluded.push({ product: p, why: "متذبذب — لا يناسب موعداً قريباً أو ثابتاً" });
      continue;
    }
    if (a.horizon === "under_1y" && p.riskLevel > 1) {
      excluded.push({ product: p, why: "مخاطرة أعلى من المناسب لأقل من سنة" });
      continue;
    }
    if (a.preference === "saudi_only" && p.region === "global_usd") {
      excluded.push({ product: p, why: "بالدولار وخارج المملكة" });
      continue;
    }
    if (a.preference === "gold_focus" && p.category !== "gold" && p.riskLevel > 2) {
      excluded.push({ product: p, why: "خارج تركيزكِ على الذهب" });
      continue;
    }
    let score = 0;
    const reasons: string[] = [];
    if (p.suitableHorizons.includes(a.horizon)) {
      score += 40;
      reasons.push("يطابق المدة الزمنية لحلمكِ");
    }
    if (p.goalsFit.includes(a.goal)) {
      score += 35;
      reasons.push("يدعم أولويتكِ المختارة");
    }
    if (a.preference === "gold_focus" && p.category === "gold") {
      score += 25;
      reasons.push("يمنحكِ تعرضاً مباشراً للذهب");
    } else if (
      a.preference === "global_ok" &&
      (p.region === "global_usd" || p.region === "global_in_sar")
    ) {
      score += 15;
      reasons.push("يضيف تنويعاً عالمياً متوافقاً مع الشريعة");
    } else if (a.preference === "saudi_only" && p.currency === "SAR") {
      score += 15;
      reasons.push("بالريال السعودي دون مخاطر صرف");
    }
    if (p.settlementDays <= 2) {
      score += 10;
      reasons.push("تصل فلوسه خلال يومي عمل أو أقل");
    }
    if (score < 45) {
      excluded.push({ product: p, why: "لا يطابق المدة ولا الأولوية بما يكفي" });
      continue;
    }
    const badge: FitBadge =
      score >= 80 ? "ملاءمة عالية جداً" : score >= 60 ? "خيار مناسب للدراسة" : "للتنويع الثانوي";
    matches.push({ product: p, score, badge, reasons });
  }
  matches.sort(
    (x, y) =>
      y.score - x.score ||
      x.product.riskLevel - y.product.riskLevel ||
      x.product.id.localeCompare(y.product.id),
  );
  return { matches: matches.slice(0, limit), excluded, guarded };
}
