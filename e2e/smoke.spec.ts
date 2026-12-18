import { expect, test } from "@playwright/test";

const HUBS = [
  { path: "/", heading: "لوحتي" },
  { path: "/dreams", heading: "أحلامي وقراراتي" },
  { path: "/portfolio", heading: "محفظتي وسجلّي" },
  { path: "/learn", heading: "تعلّمي واختاري" },
  { path: "/lab", heading: "المختبر والإعدادات" },
];

test("every hub renders RTL Arabic with the app shell", async ({ page }) => {
  for (const hub of HUBS) {
    await page.goto(hub.path);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.getByRole("heading", { level: 1, name: hub.heading })).toBeAttached();
    await expect(page.getByRole("navigation", { name: "الأقسام الرئيسية" })).toBeVisible();
  }
});

test("demo banner is visible and switches to the empty personal vault", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("demo-banner")).toBeVisible();
  await expect(page.getByText("١٢٠٬٠٠٠").first()).toBeVisible();
  await page.getByRole("button", { name: "انتقلي إلى مساحتي الخاصة", exact: true }).click();
  await expect(page.getByTestId("demo-banner")).toHaveCount(0);
  await expect(page.getByText("غير مُدخل بعد").first()).toBeVisible();
  await expect(page.getByText("١٢٠٬٠٠٠")).toHaveCount(0);
});

test("privacy shield blurs amounts and survives reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "إخفاء الأرقام" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "on");
  const filter = await page
    .getByTestId("money")
    .first()
    .evaluate((el) => getComputedStyle(el).filter);
  expect(filter).toContain("blur");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "on");
  await expect(page.getByRole("button", { name: "إظهار الأرقام" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("deep mode reveals advanced tools", async ({ page }) => {
  await page.goto("/lab");
  await expect(page.getByRole("heading", { name: /مختبر «ماذا لو؟»/ })).toHaveCount(0);
  await page.getByRole("button", { name: "اعرضيها في مسار التعمق" }).click();
  await expect(page.getByRole("heading", { name: /مختبر «ماذا لو؟»/ })).toBeVisible();
});

test("numerals switch to Western digits", async ({ page }) => {
  await page.goto("/lab");
  await page.getByRole("radio", { name: "0123" }).click();
  await page.getByRole("link", { name: /لوحتي/ }).first().click();
  await expect(page.getByText("120,000").first()).toBeVisible();
});

test("PWA manifest is served", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBeTruthy();
  const m = await res.json();
  expect(m.dir).toBe("rtl");
  expect(m.display).toBe("standalone");
});

test("no horizontal overflow at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const tools = ["wallet", "afford", "compare", "car", "gold", "photo"].map((t) => ({
    path: `/dreams/${t}`,
  }));
  const portfolio = ["ledger", "holdings", "dca", "liquidity", "products"].map((t) => ({
    path: `/portfolio/${t}`,
  }));
  const learn = [
    "wizard",
    "academy",
    "academy/lesson-01",
    "guides",
    "scam",
    "glossary",
    "roadmap",
  ].map((t) => ({
    path: `/learn/${t}`,
  }));
  const lab = ["profile", "allocation", "income", "accelerator", "stress", "bridge"].map((t) => ({
    path: `/lab/${t}`,
  }));
  for (const hub of [...HUBS, { path: "/start" }, ...tools, ...portfolio, ...learn, ...lab]) {
    await page.goto(hub.path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, hub.path).toBeLessThanOrEqual(0);
  }
});
