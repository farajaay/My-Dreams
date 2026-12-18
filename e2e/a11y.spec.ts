import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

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

for (const route of ROUTES) {
  test(`axe WCAG 2.1 AA: ${route}`, async ({ page }) => {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const summary = violations.map(
      (v) =>
        `${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(" "))
          .join(" | ")}`,
    );
    expect(summary, summary.join("\n")).toEqual([]);
  });
}
