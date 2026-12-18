import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// WCAG 2.1 AA sweep over every route (demo vault data loads by default).
const ROUTES = [
  "/",
  "/start",
  "/dreams",
  "/dreams/afford",
  "/dreams/car",
  "/dreams/compare",
  "/dreams/gold",
  "/dreams/photo",
  "/dreams/wallet",
  "/portfolio",
  "/portfolio/dca",
  "/portfolio/holdings",
  "/portfolio/ledger",
  "/portfolio/liquidity",
  "/portfolio/products",
  "/learn",
  "/learn/academy",
  "/learn/academy/lesson-01",
  "/learn/glossary",
  "/learn/guides",
  "/learn/roadmap",
  "/learn/scam",
  "/learn/wizard",
  "/lab",
  "/lab/profile",
  "/lab/allocation",
  "/lab/income",
  "/lab/accelerator",
  "/lab/stress",
  "/lab/bridge",
];

for (const path of ROUTES) {
  test(`a11y: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const summary = violations.map(
      (v) => `${v.impact} ${v.id}: ${v.nodes.length}× — ${v.nodes[0]?.target.join(" ")}`,
    );
    expect(summary, summary.join("\n")).toEqual([]);
  });
}
