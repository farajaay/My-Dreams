/**
 * Excel bridge mapping (pure). Export: readable RTL sheets of the vault. Import: the profile
 * sheet only, as a previewed diff — nothing is written until she confirms, and never into the demo.
 */
import { fromJsonHalalas, type Halalas } from "@/lib/finance-engine/money";
import type { VaultDoc, VaultProfile } from "@/lib/vault/model";

export type Cell = string | number | boolean | null;
export interface SheetOut {
  sheet: string;
  data: Cell[][];
}

type Kind = "money" | "int" | "pct" | "text" | "date";
export const PROFILE_FIELDS: { key: keyof VaultProfile; label: string; kind: Kind }[] = [
  { key: "displayName", label: "الاسم", kind: "text" },
  { key: "openingDate", label: "تاريخ البداية", kind: "date" },
  { key: "confirmedCash", label: "النقد المؤكد (ر.س)", kind: "money" },
  { key: "investments", label: "الاستثمارات (ر.س)", kind: "money" },
  { key: "gold", label: "الذهب (ر.س)", kind: "money" },
  { key: "debt", label: "الديون (ر.س)", kind: "money" },
  { key: "monthlyIncome", label: "الدخل الشهري (ر.س)", kind: "money" },
  { key: "monthlyEssentials", label: "المصاريف الأساسية الشهرية (ر.س)", kind: "money" },
  { key: "monthlyCommitments", label: "الالتزامات الشهرية (ر.س)", kind: "money" },
  { key: "emergencyMonths", label: "أشهر الأمان", kind: "int" },
  { key: "monthlySavings", label: "الادخار الشهري (ر.س)", kind: "money" },
  { key: "monthlyEnjoyment", label: "مخصص الدلع الشهري (ر.س)", kind: "money" },
  { key: "assumedAnnualReturn", label: "العائد السنوي المفترض (نسبة عشرية)", kind: "pct" },
  { key: "annualInflation", label: "التضخم السنوي المفترض (نسبة عشرية)", kind: "pct" },
];

/** Halalas → SAR number with two decimals (exact for any realistic household amount). */
const toSar = (h: Halalas | null): number | null => (h === null ? null : Number(h) / 100);

function cellOf(kind: Kind, v: unknown): Cell {
  if (v === null || v === undefined) return null;
  if (kind === "money") return toSar(v as Halalas);
  if (kind === "pct") return Number(v);
  return v as Cell;
}

export function exportSheets(doc: VaultDoc): SheetOut[] {
  const profile: Cell[][] = [
    ["key", "البند", "القيمة"],
    ...PROFILE_FIELDS.map((f) => [f.key, f.label, cellOf(f.kind, doc.profile[f.key])]),
  ];
  const dreams: Cell[][] = [
    [
      "الحلم",
      "الأولوية",
      "التصنيف",
      "المبلغ المستهدف",
      "المحجوز",
      "الشهري المخطط",
      "الموعد",
      "قابل للتأجيل",
    ],
    ...doc.dreams.map((d) => [
      d.name,
      d.priority,
      d.category,
      toSar(d.target),
      toSar(d.reserved),
      toSar(d.plannedMonthly),
      d.deadline,
      d.postponable ? "نعم" : "لا",
    ]),
  ];
  const wallet: Cell[][] = [
    ["التاريخ", "البند", "الفئة", "المبلغ", "ملاحظة"],
    ...(doc.wallet?.purchases ?? []).map((p) => [
      p.date,
      p.item,
      p.category,
      toSar(p.amount),
      p.note ?? null,
    ]),
  ];
  const ledger: Cell[][] = [
    [
      "المعرّف",
      "التاريخ",
      "النوع",
      "الرمز",
      "الوحدات",
      "سعر الوحدة",
      "المبلغ",
      "الرسوم",
      "يعكس",
      "ملاحظة",
    ],
    ...doc.ledger.events.map((e): Cell[] => {
      const base = [e.id, e.date, e.kind] as Cell[];
      const note = e.note ?? null;
      switch (e.kind) {
        case "buy":
        case "sell":
          return [...base, e.symbol, e.units, toSar(e.unitPrice), null, toSar(e.fee), null, note];
        case "dividend":
          return [...base, e.symbol, null, null, toSar(e.amount), null, null, note];
        case "reversal":
          return [...base, null, null, null, null, null, e.reverses, note];
        default:
          return [...base, null, null, null, toSar(e.amount), null, null, note];
      }
    }),
  ];
  return [
    { sheet: "الملف الشخصي", data: profile },
    { sheet: "الأحلام", data: dreams },
    { sheet: "صندوق الدلع", data: wallet },
    { sheet: "سجل الاستثمار", data: ledger },
  ];
}

export interface ProfileChange {
  key: keyof VaultProfile;
  label: string;
  before: string;
  after: string;
}
export interface ImportPreview {
  changes: ProfileChange[];
  next: Partial<VaultProfile>;
  errors: string[];
}

const show = (kind: Kind, v: unknown): string =>
  v === null || v === undefined || v === ""
    ? "—"
    : kind === "money"
      ? String(toSar(v as Halalas))
      : String(v);

function parseCell(kind: Kind, c: unknown): { ok: true; v: unknown } | { ok: false } {
  if (c === null || c === undefined || c === "") return { ok: true, v: null };
  const s = String(c).trim();
  if (kind === "text") return { ok: true, v: s };
  if (kind === "date") {
    const iso = c instanceof Date ? c.toISOString().slice(0, 10) : s;
    return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? { ok: true, v: iso } : { ok: false };
  }
  if (!/^-?\d+(\.\d+)?$/.test(s)) return { ok: false };
  if (kind === "int")
    return /^\d+$/.test(s) && Number(s) <= 60 ? { ok: true, v: Number(s) } : { ok: false };
  if (kind === "pct") return Math.abs(Number(s)) < 1 ? { ok: true, v: s } : { ok: false };
  // money: at most two decimals, non-negative, exact conversion through the string.
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return { ok: false };
  const [i, f = ""] = s.split(".");
  return { ok: true, v: fromJsonHalalas(Number(i) * 100 + Number(f.padEnd(2, "0"))) };
}

/** Rows of the «الملف الشخصي» sheet → diff against the current profile. Unknown keys are ignored. */
export function previewProfileImport(rows: unknown[][], current: VaultProfile): ImportPreview {
  const changes: ProfileChange[] = [];
  const next: Partial<VaultProfile> = {};
  const errors: string[] = [];
  for (const row of rows.slice(1)) {
    const f = PROFILE_FIELDS.find((x) => x.key === row[0]);
    if (!f) continue;
    const r = parseCell(f.kind, row[2]);
    if (!r.ok) {
      errors.push(`قيمة غير صالحة في «${f.label}»`);
      continue;
    }
    const before = show(f.kind, current[f.key]);
    const after = show(f.kind, r.v);
    if (before !== after) {
      changes.push({ key: f.key, label: f.label, before, after });
      (next as Record<string, unknown>)[f.key] = r.v;
    }
  }
  return { changes, next, errors };
}
