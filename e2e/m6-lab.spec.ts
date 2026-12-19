import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

async function fill(page: Page, label: string, value: string) {
  const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await page.getByLabel(new RegExp(`^${esc}( \\*)?$`)).fill(value);
}
const main = (page: Page) => page.locator("#main");

test("lab hub links to all six tools", async ({ page }) => {
  await page.goto("/lab");
  for (const href of ["profile", "allocation", "bridge"]) {
    await expect(main(page).locator(`a[href="/lab/${href}"]`).first()).toBeAttached();
  }
  await main(page).getByRole("radio", { name: "التعمق", exact: true }).click();
  for (const href of ["income", "accelerator", "stress"]) {
    await expect(main(page).locator(`a[href="/lab/${href}"]`).first()).toBeAttached();
  }
});

test("profile: answers drive the band and persist", async ({ page }) => {
  await page.goto("/lab/profile");
  await expect(page.getByText("النمط المعتمد")).toBeVisible();
  const first = page.locator("fieldset").first();
  await first.locator("label").nth(4).click();
  await page.getByRole("button", { name: "حفظ إجاباتي" }).click();
  await expect(page.getByText("حُفظت إجاباتكِ.")).toBeVisible();
  await page.reload();
  await expect(first.locator("input").nth(4)).toBeChecked();
});

test("allocation: nine buckets and weight validation", async ({ page }) => {
  await page.goto("/lab/allocation");
  await expect(page.getByText("المجموع = صافي الثروة")).toBeVisible();
  await expect(page.getByText("افتراض تقديري").first()).toBeVisible();
  const custom = page.getByRole("region", { name: "توزيعي الخاص" });
  await custom.getByLabel("ذهب").fill("50");
  await expect(page.getByRole("alert").filter({ hasText: "١٠٠٪" })).toBeVisible();
  await custom.getByLabel("ذهب").fill("10");
  await expect(page.getByRole("row", { name: /توزيعي الخاص/ }).getByText(/نمطي/)).toBeVisible();
});

test("allocation: drift of ledger holdings against a chosen strategy", async ({ page }) => {
  await page.goto("/lab/allocation");
  const drift = page.getByRole("region", { name: "هل ابتعدت محفظتي عن استراتيجيتي؟" });
  const table = drift.getByRole("region", { name: "جدول انحراف المحفظة عن الاستراتيجية" });
  await expect(table.getByRole("row", { name: /صكوك ودخل ثابت/ })).toBeVisible();
  await expect(drift.getByText("نمطي المعتمد")).toBeAttached();
  await drift.getByLabel("أقارن محفظتي بـ").selectOption("growth");
  await expect(
    table.getByRole("row", { name: /أسهم/ }).getByText("٦٠٪", { exact: true }),
  ).toBeVisible();
  await expect(drift.getByRole("status")).toBeVisible();
  await expect(drift.getByText(/أقدم من ٢٤ ساعة/)).toBeVisible();
});

test("income: required capital and the 12% guardrail", async ({ page }) => {
  await page.goto("/lab/income");
  await fill(page, "الدخل الشهري الذي أريده (بريالات اليوم)", "10000");
  await expect(page.getByText("رأس المال المطلوب")).toBeVisible();
  await fill(page, "العائد السنوي المفترض", "15");
  await expect(page.getByText("عائد غير واقعي")).toBeVisible();
});

test("accelerator: reverse calculator", async ({ page }) => {
  await page.goto("/lab/accelerator");
  await expect(page.getByRole("table", { name: "أثر الإضافة الشهرية على كل حلم" })).toBeVisible();
  await fill(page, "المبلغ الذي أريده", "24000");
  await fill(page, "خلال كم شهر؟", "24");
  await expect(page.getByText("المطلوب شهرياً بلا نمو")).toBeVisible();
  await expect(page.getByText("١٬٠٠٠").first()).toBeVisible();
});

test("stress: shock details and a seeded Monte Carlo", async ({ page }) => {
  await page.goto("/lab/stress");
  const rows = page.getByRole("table", { name: "أثر كل صدمة" }).locator("tbody tr");
  await expect(rows).toHaveCount(15);
  await rows.nth(5).getByRole("button").click();
  await expect(rows.nth(5).getByRole("button")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "شغّلي المحاكاة" }).click();
  await expect(page.getByText("الوسيط (٥٠٪)")).toBeVisible({ timeout: 20000 });
});

test("bridge: excel export → import preview, and encrypted backup round-trip", async ({ page }) => {
  await page.goto("/lab/bridge");
  const [xlsx] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "تنزيل ملف إكسل" }).click(),
  ]);
  expect(xlsx.suggestedFilename()).toMatch(/\.xlsx$/);
  const xlsxPath = await xlsx.path();
  await page.locator('input[type="file"]').first().setInputFiles(xlsxPath);
  await expect(page.getByText(/^الملف الشخصي: /)).toBeVisible();
  await expect(page.getByText(/^الأحلام: .+ جديد/)).toBeVisible();
  await expect(page.getByText("صندوق الدلع غير مفعّل", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "طبّقي التغييرات على مساحتي الخاصة" }).click();
  await expect(page.getByText("طُبّق الاستيراد على مساحتكِ الخاصة.")).toBeVisible();
  await expect(page.getByTestId("demo-banner")).toHaveCount(0);
  // Same file again: dreams match by id, so nothing changes.
  await page.locator('input[type="file"]').first().setInputFiles([]);
  await page.locator('input[type="file"]').first().setInputFiles(xlsxPath);
  await expect(page.getByText("لا فروق عن بياناتكِ الحالية.")).toBeVisible();

  await page.getByLabel("عبارة المرور", { exact: true }).fill("a long passphrase 1");
  await page.getByLabel("أعيدي كتابتها").fill("a long passphrase 1");
  const [bak] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "تنزيل النسخة المشفّرة" }).click(),
  ]);
  const bakPath = await bak.path();
  expect(await readFile(bakPath, "utf8")).not.toContain("سارة");
  await page.locator('input[type="file"]').nth(1).setInputFiles(bakPath);
  await page.getByLabel("عبارة مرور النسخة").fill("wrong passphrase!!");
  await page.getByRole("button", { name: "افتحي النسخة للمعاينة" }).click();
  await expect(page.getByText("عبارة المرور غير صحيحة، أو أن الملف تعرّض للتعديل.")).toBeVisible();
  await page.getByLabel("عبارة مرور النسخة").fill("a long passphrase 1");
  await page.getByRole("button", { name: "افتحي النسخة للمعاينة" }).click();
  await page.getByRole("button", { name: "نعم، استبدلي مساحتي الخاصة" }).click();
  await expect(page.getByText("استُعيدت النسخة في مساحتكِ الخاصة.")).toBeVisible();
});
