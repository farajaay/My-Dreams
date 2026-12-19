import { describe, expect, it } from "vitest";
import { sar } from "@/lib/finance-engine/money";
import { demoVault, emptyProfile } from "@/lib/vault/model";
import {
  exportSheets,
  previewDreamsImport,
  previewProfileImport,
  previewWalletImport,
} from "./excel";

const doc = demoVault("2026-12-18T09:00:00.000Z");

describe("excel bridge", () => {
  it("exports four sheets with every profile field", () => {
    const s = exportSheets(doc);
    expect(s.map((x) => x.sheet)).toEqual([
      "الملف الشخصي",
      "الأحلام",
      "صندوق الدلع",
      "سجل الاستثمار",
    ]);
    expect(s[0]!.data).toHaveLength(15);
    expect(s[1]!.data.length).toBe(doc.dreams.length + 1);
  });
  it("round-trips the profile sheet exactly (no changes against itself)", () => {
    const rows = exportSheets(doc)[0]!.data;
    const p = previewProfileImport(rows, doc.profile);
    expect(p.errors).toEqual([]);
    expect(p.changes).toEqual([]);
  });
  it("previews changes into an empty profile and rejects bad cells", () => {
    const rows = [
      ["key", "البند", "القيمة"],
      ["confirmedCash", "", 1234.56],
      ["emergencyMonths", "", 6],
      ["debt", "", "abc"],
      ["unknownKey", "", 5],
    ];
    const p = previewProfileImport(rows, emptyProfile());
    expect(p.next.confirmedCash).toBe(sar("1234.56"));
    expect(p.next.emergencyMonths).toBe(6);
    expect(p.changes).toHaveLength(2);
    expect(p.errors).toHaveLength(1);
  });

  it("round-trips dreams and wallet sheets with no changes", () => {
    const s = exportSheets(doc);
    let n = 0;
    const id = () => `new-${++n}`;
    const d = previewDreamsImport(s[1]!.data, doc.dreams, id);
    expect(d.errors).toEqual([]);
    expect(d.changes).toEqual([]);
    expect(d.next).toEqual(doc.dreams);
    const purchases = doc.wallet!.purchases;
    const w = previewWalletImport(s[2]!.data, purchases, id, {
      from: "2026-12-01",
      to: "2026-12-31",
    });
    expect(w.errors).toEqual([]);
    expect(w.changes).toEqual([]);
  });
  it("matches dreams by id, adds new rows, keeps missing ones, and rejects bad rows", () => {
    const rows = exportSheets(doc)[1]!.data.map((r) => [...r]);
    const first = doc.dreams[0]!;
    rows[1]![5] = 999.5; // المحجوز of the first dream
    rows.splice(2, 1); // drop the second dream from the sheet → kept, not deleted
    rows.push(["", "حلم جديد", "", "سفر ومتعة", 5000, "", "", "2028-01-01", "لا"]);
    rows.push(["", "ناقص", "", "", "", "", "", "", ""]);
    rows.push([first.id, "مكرر", "", "", 1, "", "", "2028-01-01", ""]);
    const p = previewDreamsImport(rows, doc.dreams, () => "dr-new");
    expect(p.next).toHaveLength(doc.dreams.length + 1);
    expect(p.next[0]!.reserved).toBe(sar("999.5"));
    expect(p.next[1]).toEqual(doc.dreams[1]);
    const added = p.next.at(-1)!;
    expect(added).toMatchObject({ id: "dr-new", category: "travel", postponable: false });
    expect(added.priority).toBe(Math.max(...doc.dreams.map((d) => d.priority)) + 1);
    expect(p.changes.map((c) => c.status)).toEqual(["update", "add"]);
    expect(p.changes[0]!.fields).toEqual([
      { label: "المحجوز", before: String(Number(first.reserved) / 100), after: "999.5" },
    ]);
    expect(p.errors).toHaveLength(2);
  });
  it("falls back to the name for files exported before the id column", () => {
    const rows = exportSheets(doc)[1]!.data.map((r) => r.slice(1));
    rows[1]![2] = "photography";
    const p = previewDreamsImport(rows, doc.dreams, () => "x");
    expect(p.errors).toEqual([]);
    expect(p.next).toHaveLength(doc.dreams.length);
  });
  it("keeps wallet purchases inside the wallet's dates", () => {
    const rows = [
      ["المعرّف", "التاريخ", "البند", "الفئة", "المبلغ", "ملاحظة"],
      ["", "2026-12-05", "قهوة", "مشروبات", 25, ""],
      ["", "2027-02-01", "مستقبل", "", 10, ""],
      ["", "2026-11-30", "قديم", "", 10, ""],
      ["", "2026-12-06", "صفر", "", 0, ""],
    ];
    const p = previewWalletImport(rows, [], () => "dl-1", { from: "2026-12-01", to: "2026-12-19" });
    expect(p.next).toEqual([
      { id: "dl-1", date: "2026-12-05", item: "قهوة", category: "مشروبات", amount: sar("25") },
    ]);
    expect(p.errors).toHaveLength(3);
  });
  it("reports missing required columns", () => {
    const p = previewWalletImport([["التاريخ", "البند"]], [], () => "x", { from: "", to: "9" });
    expect(p.errors[0]).toMatch(/أعمدة ناقصة/);
  });
});
