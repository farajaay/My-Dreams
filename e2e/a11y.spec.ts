import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Every static route must pass axe (WCAG 2.1 A/AA + best practice) with zero violations. */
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

test("all routes have no axe violations", async ({ page }) => {
  test.setTimeout(120_000);
  const found: string[] = [];
  for (const path of ROUTES) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
      .analyze();
    for (const v of violations) found.push(`${path}: ${v.id} (${v.nodes.length})`);
  }
  expect(found).toEqual([]);
});
