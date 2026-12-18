import { expect, test, type Page } from "@playwright/test";

async function fill(page: Page, label: string, value: string) {
  const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await page.getByLabel(new RegExp(`^${esc}( \\*)?$`)).fill(value);
}

test("onboarding activates the personal vault and the dashboard reflects it", async ({ page }) => {
  await page.goto("/start");
  await page
    .locator("#main")
    .getByRole("button", { name: "انتقلي إلى مساحتي الخاصة", exact: true })
    .click();
  await fill(page, "النقد المؤكد في حساباتي", "50000");
  await page.getByRole("button", { name: "التالي" }).click();
  await fill(page, "دخلي الشهري الصافي", "15000");
  await fill(page, "مصاريفي الأساسية الشهرية", "6000");
  await fill(page, "التزامات شهرية ثابتة", "0");
  await fill(page, "ما أستطيع ادخاره شهرياً", "3000");
  await page.getByRole("button", { name: "التالي" }).click();
  await fill(page, "مخصص الدلع الشهري", "500");
  await page.getByRole("button", { name: "التالي" }).click();
  await page.getByRole("button", { name: "تخطّي الآن" }).click();
  await page.getByRole("button", { name: "حفظ والمراجعة" }).click();
  await page.getByRole("button", { name: "تفعيل مساحتي" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("demo-banner")).toHaveCount(0);
  await expect(page.getByText("٥٠٬٠٠٠").first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("٥٠٬٠٠٠").first()).toBeVisible();
});

test("adding a dream shows it in the gallery and persists", async ({ page }) => {
  await page.goto("/dreams");
  await page.getByRole("button", { name: "أضيفي حلماً" }).click();
  await fill(page, "اسم الحلم", "رحلة اليابان");
  await fill(page, "السعر المستهدف", "18000");
  await fill(page, "الموعد", "2028-03-01");
  await fill(page, "ادخار شهري له", "800");
  await page.getByRole("button", { name: "حفظ الحلم" }).click();
  await expect(page.getByRole("heading", { name: "رحلة اليابان" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "رحلة اليابان" })).toBeVisible();
});

test("wallet logs a guilt-free purchase", async ({ page }) => {
  await page.goto("/dreams/wallet");
  await fill(page, "الشيء", "قهوة مختصة");
  await fill(page, "المبلغ", "45");
  await page.getByRole("button", { name: "تسجيل بلا ذنب ✓" }).click();
  await expect(page.getByText("قهوة مختصة", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "حذف قهوة مختصة", exact: true }).click();
  await expect(page.getByText("قهوة مختصة", { exact: true })).toHaveCount(0);
});

test("afford gives a verdict only after the price is entered", async ({ page }) => {
  await page.goto("/dreams/afford");
  await expect(page.getByText("تقدرين عليها اليوم")).toHaveCount(0);
  await fill(page, "السعر النقدي", "1000");
  await expect(page.getByText(/تقدرين عليها/).first()).toBeVisible();
});

test("car, gold and photography planners compute from inputs", async ({ page }) => {
  await page.goto("/dreams/car");
  await fill(page, "سعر السيارة اليوم", "150000");
  await expect(page.getByText("السعر المتوقع بعد سنتين")).toBeVisible();

  await page.goto("/dreams/gold");
  await fill(page, "الوزن بالغرام", "10.5");
  await fill(page, "سعر غرام الذهب الخالص (٢٤) بالريال", "312.40");
  await expect(page.getByText(/ضريبة/).first()).toBeVisible();

  await page.goto("/dreams/photo");
  await fill(page, "سعر المعدات الجديدة", "12000");
  await fill(page, "سعر الجلسة", "600");
  await expect(page.getByTestId("photo-scenarios")).toBeVisible();
  await expect(page.getByText("خلاصة القرار")).toBeVisible();
});

test("external links show the destination and stay on the allowlist", async ({ page }) => {
  await page.goto("/dreams/gold");
  const links = page.locator('a[target="_blank"]');
  const n = await links.count();
  for (let i = 0; i < n; i++) {
    const href = (await links.nth(i).getAttribute("href")) ?? "";
    expect(new URL(href).protocol).toBe("https:");
    expect(new URL(href).hostname).not.toBe("moyasar.sahmcapital.com");
  }
});
