import { expect, test } from "@playwright/test";

test("wizard ranks with reasons and guards a rigid deadline", async ({ page }) => {
  await page.goto("/learn/wizard");
  await page.getByLabel("من سنة إلى سنتين").check();
  await page.getByLabel("لا — الموعد ثابت ومهم لي").check();
  await page.getByLabel("حماية رأس المال مع عائد هادئ").check();
  await page.getByLabel("داخل المملكة وبالريال السعودي فقط").check();
  await expect(page.getByText(/استبعدنا تلقائياً الأسهم/)).toBeVisible();
  const results = page.getByTestId("wizard-results");
  await expect(results.locator("> li").first()).toBeVisible();
  await expect(results.getByText("البلاد للأسهم الأمريكية")).toHaveCount(0);
  await page.getByRole("button", { name: /لماذا استُبعدت/ }).click();
  await expect(page.getByText(/لا يناسب موعداً قريباً أو ثابتاً/).first()).toBeVisible();
});

test("academy lesson: calculator, quiz, completion persists", async ({ page }) => {
  await page.goto("/learn/academy");
  await page
    .getByRole("link", { name: /الميزانية/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1, name: /الميزانية/ })).toBeVisible();
  await page.getByLabel("دخل ناقص مصروف").fill("6000");
  await expect(page.getByText("٢٥٠٠")).toBeVisible();
  await page.getByText("هل الراتب كله متاح؟").click();
  await expect(page.getByText("لا، اطرحي الالتزامات أولاً")).toBeVisible();
  await page.getByRole("button", { name: "أكملتُ الدرس" }).click();
  await expect(page.getByText(/أكملتِه في/)).toBeVisible();
  await page.goto("/learn/academy");
  await expect(page.getByText("١ من ٢٦ درساً")).toBeVisible();
});

test("glossary search folds Arabic and supports ?q= deep links", async ({ page }) => {
  await page.goto("/learn/glossary");
  const list = page.getByTestId("glossary-list");
  await expect(list.locator("> li")).toHaveCount(112);
  await page.getByLabel("ابحثي بالعربية أو الإنجليزية").fill("الميزانيّة");
  await expect(list.getByRole("heading", { name: /^الميزانية/ })).toBeVisible();
  await page.goto("/learn/glossary?q=XIRR");
  await expect(list.getByRole("heading", { name: /العائد المرجح بالنقود/ })).toBeVisible();
});

test("tool pages link to their glossary term", async ({ page }) => {
  await page.goto("/portfolio/dca");
  await page.getByRole("link", { name: "ما معنى «الشراء الدوري»؟" }).click();
  await expect(
    page.getByTestId("glossary-list").getByRole("heading", { name: /الشراء الدوري/ }),
  ).toBeVisible();
});

test("scam shield flags danger and lists official channels", async ({ page }) => {
  await page.goto("/learn/scam");
  await page.getByLabel("رمز تحقق").check();
  await page.getByRole("button", { name: "افحصي العرض" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "أوقفي التحويل الآن" })).toBeVisible();
  await expect(page.locator('a[href^="https://sama.gov.sa"]').first()).toBeVisible();
});

test("guides show licensed platforms with CMA verification links", async ({ page }) => {
  await page.goto("/learn/guides#platforms");
  await expect(page.getByRole("link", { name: /تحققي في سجل الهيئة/ }).first()).toBeVisible();
  await page.getByText("صندوق سوق نقد").first().click();
  await expect(page.getByText("نقطة البداية:").first()).toBeVisible();
});

test("roadmap month completion persists", async ({ page }) => {
  await page.goto("/learn/roadmap");
  await page.getByRole("button", { name: "أنجزتُ الشهر 1", exact: true }).click();
  await expect(page.getByText("١ من ١٢ شهراً")).toBeVisible();
  await page.reload();
  await expect(page.getByText("١ من ١٢ شهراً")).toBeVisible();
});

test("every learn page link to the app resolves (no 404)", async ({ page, request }) => {
  await page.goto("/learn/glossary");
  const hrefs = await page
    .getByTestId("glossary-list")
    .locator("a")
    .evaluateAll((as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).pathname))]);
  for (const h of hrefs) expect((await request.get(h)).status(), h).toBe(200);
});
