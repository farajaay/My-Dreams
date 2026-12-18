import { expect, test, type Page } from "@playwright/test";

async function fill(page: Page, label: string, value: string) {
  const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await page
    .getByLabel(new RegExp(`^${esc}( \\*)?$`))
    .first()
    .fill(value);
}

test("quotes API is allowlisted, read-only and never invents a price", async ({ request }) => {
  const res = await request.get("/api/quotes?symbols=9403.SR,EVIL");
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body.configured).toBe(false);
  expect(body.rejected).toEqual(["EVIL"]);
  expect(body.quotes).toHaveLength(1);
  expect(body.quotes[0].price).toBeNull();
  expect(body.quotes[0].status).toBe("missing");
});

test("holdings flag the stale demo price, then accept a dated manual price", async ({ page }) => {
  await page.goto("/portfolio/holdings");
  const table = page.getByTestId("holdings-table");
  await expect(table.getByText("قديم")).toBeVisible();
  await expect(table.getByText("٤٬٣٢٠").first()).toBeVisible();
  await fill(page, "سعر الوحدة بالريال — البلاد للصكوك السيادية السعودية", "55");
  await page.getByRole("button", { name: "حفظ السعر" }).click();
  await expect(table.getByText("محدّث")).toBeVisible();
  await expect(table.getByText("٤٬٤٠٠").first()).toBeVisible();
  await expect(page.getByText("العائد السنوي الموزون بالمبالغ (XIRR)")).toBeVisible();
  await page.getByRole("button", { name: "اعتماد قيمة الحيازات في لوحتي" }).click();
  await expect(page.getByText("حُدّث رقم الاستثمارات في لوحتكِ ✓")).toBeVisible();
});

test("header refresh explains when live prices are not configured", async ({ page }) => {
  await page.goto("/portfolio/holdings");
  await page.getByRole("button", { name: "تحديث البيانات" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "التحديث المباشر غير مفعّل" }).first(),
  ).toBeVisible();
});

test("ledger posts, blocks an oversell, and corrects with a reversal", async ({ page }) => {
  await page.goto("/portfolio/ledger");
  await fill(page, "المبلغ", "1000");
  await page.getByRole("button", { name: "تسجيل العملية" }).click();
  await expect(page.getByText("سُجّلت العملية: إيداع.")).toBeVisible();

  await page.getByLabel("نوع العملية").selectOption("sell");
  await page.getByLabel("المنتج").selectOption("9403.SR");
  await fill(page, "عدد الوحدات", "500");
  await fill(page, "سعر الوحدة", "50");
  await page.getByRole("button", { name: "تسجيل العملية" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "لا يمكن بيع وحدات أكثر" })).toBeVisible();

  page.once("dialog", (d) => void d.accept());
  await page
    .getByRole("button", { name: /^تصحيح إيداع/ })
    .first()
    .click();
  await expect(page.getByText("مُلغاة بقيد عكسي").first()).toBeVisible();
  await expect(
    page.getByTestId("ledger-list").getByText("قيد عكسي", { exact: true }),
  ).toBeVisible();
});

test("DCA splits exactly and blocks unit sizing on a stale price", async ({ page }) => {
  await page.goto("/portfolio/dca");
  await fill(page, "المبلغ الكلي", "6000");
  await expect(page.getByTestId("dca-schedule").locator("li")).toHaveCount(6);
  await expect(page.getByText(/أقدم من ٢٤ ساعة/).first()).toBeVisible();
});

test("settlement calendar finds the last safe trade date or refuses to guess", async ({ page }) => {
  await page.goto("/portfolio/liquidity");
  await expect(page.getByText("آخر موعد لتقديم طلب البيع أو الاسترداد")).toBeVisible();
  await expect(page.getByTestId("settlement-trace")).toBeVisible();
  await page.getByLabel("المنتج").selectOption("ndmc-sah-sukuk");
  await expect(page.getByText("لا نحسب هذا الموعد آلياً")).toBeVisible();
});

test("product registry filters by risk and records link checks", async ({ page }) => {
  await page.goto("/portfolio/products");
  const cards = page.getByTestId("product-card");
  await expect(cards).toHaveCount(20);
  await page.getByLabel("أعلى مخاطرة أقبلها").selectOption("1");
  await expect.poll(() => cards.count()).toBeLessThan(20);
  await page
    .getByRole("button", { name: /^الرابط يعمل — / })
    .first()
    .click();
  await expect(cards.first().getByText(/الرابط يعمل •/)).toBeVisible();
});
