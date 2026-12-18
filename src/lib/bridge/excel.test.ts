import { describe, expect, it } from "vitest";
import { sar } from "@/lib/finance-engine/money";
import { demoVault, emptyProfile } from "@/lib/vault/model";
import { exportSheets, previewProfileImport } from "./excel";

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
});
