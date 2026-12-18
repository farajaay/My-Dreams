import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Every route, scanned with axe (WCAG 2.1 A/AA) in starter and deep mode. */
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

for (const mode of ["starter", "deep"] as const) {
  test(`axe: no WCAG 2.1 AA violations (${mode})`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.addInitScript((m) => {
      localStorage.setItem("mmd.prefs.v1", JSON.stringify({ mode: m }));
    }, mode);
    const report: string[] = [];
    for (const path of ROUTES) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      for (const v of violations) {
        const targets = v.nodes
          .slice(0, 4)
          .map((n) => n.target.join(" "))
          .join(" | ");
        report.push(`${path} [${v.id}/${v.impact}] ×${v.nodes.length}: ${targets}`);
      }
    }
    expect(report, report.join("\n")).toEqual([]);
  });
}
