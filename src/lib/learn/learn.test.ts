import { describe, expect, it } from "vitest";
import products from "@/data/kit/saudi-products.json";
import glossary from "@/data/kit/financial-glossary.json";
import guides from "@/data/kit/guides-and-safety.json";
import { HELD_BACK, isAllowedUrl } from "@/components/ui/ExternalLink";
import { foldArabic, matches } from "./normalize";
import { appRoute, KNOWN_KIT_ROUTES } from "./routes";
import { rankProducts, type WizardAnswers } from "./wizard";

const P = products.products;

describe("wizard guardrails", () => {
  it("never offers volatile products for a rigid or sub-1y deadline", () => {
    for (const horizon of ["under_1y", "1_2y", "3_5y", "5y_plus"] as const) {
      const a: WizardAnswers = {
        horizon,
        flexibility: "rigid",
        goal: "growth",
        preference: "global_ok",
      };
      const r = rankProducts(P, a, 99);
      expect(r.guarded).toBe(true);
      for (const m of r.matches) expect(m.product.allowsRigidDeadline).toBe(true);
    }
    const r = rankProducts(
      P,
      { horizon: "under_1y", flexibility: "flexible", goal: "growth", preference: "global_ok" },
      99,
    );
    for (const m of r.matches) expect(m.product.riskLevel).toBe(1);
  });

  it("explains every point and respects the Saudi-only preference", () => {
    const r = rankProducts(
      P,
      { horizon: "5y_plus", flexibility: "flexible", goal: "growth", preference: "saudi_only" },
      99,
    );
    expect(r.matches.length).toBeGreaterThan(0);
    for (const m of r.matches) {
      expect(m.product.region).not.toBe("global_usd");
      expect(m.reasons.length).toBeGreaterThan(0);
    }
    expect(r.matches.length + r.excluded.length).toBe(P.length);
  });

  it("is deterministic and sorted by score then lower risk", () => {
    const a: WizardAnswers = {
      horizon: "3_5y",
      flexibility: "flexible",
      goal: "income",
      preference: "global_ok",
    };
    const x = rankProducts(P, a).matches.map((m) => m.product.id);
    expect(rankProducts(P, a).matches.map((m) => m.product.id)).toEqual(x);
    const s = rankProducts(P, a).matches.map((m) => m.score);
    expect([...s].sort((p, q) => q - p)).toEqual(s);
  });
});

describe("arabic search folding", () => {
  it("folds hamza, ta marbuta, diacritics and digits", () => {
    expect(foldArabic("الميزانيّة")).toBe("الميزانيه");
    expect(foldArabic("أُصول ٣")).toBe("اصول 3");
    expect(matches("صندوق المؤشر المتداول ETF", "مؤشر etf")).toBe(true);
    expect(matches("الميزانية", "ذهب")).toBe(false);
  });
});

describe("kit links", () => {
  it("maps every kit route to a real page", () => {
    const used = new Set([
      ...glossary.terms.map((t) => t.appRoute),
      ...guides.firstYearJourney.map((m) => m.appRoute),
    ]);
    for (const r of used) expect(KNOWN_KIT_ROUTES, r).toContain(r);
    expect(appRoute("/portfolio/buy-planner")).toBe("/portfolio/dca");
  });

  it("every official URL in guides and safety is allowlisted https, except held-back hosts", () => {
    const urls = JSON.stringify(guides).match(/https?:\/\/[^"]+/g) ?? [];
    expect(urls.length).toBeGreaterThan(10);
    const bad = urls.filter((u) => !isAllowedUrl(u) && !HELD_BACK.has(new URL(u).hostname));
    expect(bad).toEqual([]);
  });
});
