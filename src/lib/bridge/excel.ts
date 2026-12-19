/**
 * Excel bridge mapping (pure). Export: readable RTL sheets of the vault. Import: the profile,
 * dreams and wallet sheets as previewed diffs (dreams and purchases matched by id) — nothing is
 * written until she confirms, never into the demo, and nothing is ever deleted by an import.
 */
import { DREAM_CATEGORY_AR, type DreamCategory } from "@/lib/finance-engine/dreams";
import { fromJsonHalalas, ZERO, type Halalas } from "@/lib/finance-engine/money";
import type { OverviewDream } from "@/lib/finance-engine/overview";
import type { VaultDoc, VaultProfile, WalletPurchase } from "@/lib/vault/model";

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

export const SHEET = {
  profile: "الملف الشخصي",
  dreams: "الأحلام",
  wallet: "صندوق الدلع",
  ledger: "سجل الاستثمار",
} as const;
const ID = "المعرّف";
const DREAM_HEADERS = [
  ID,
  "الحلم",
  "الأولوية",
  "التصنيف",
  "المبلغ المستهدف",
  "المحجوز",
  "الشهري المخطط",
  "الموعد",
  "قابل للتأجيل",
] as const;
const WALLET_HEADERS = [ID, "التاريخ", "البند", "الفئة", "المبلغ", "ملاحظة"] as const;

export function exportSheets(doc: VaultDoc): SheetOut[] {
  const profile: Cell[][] = [
    ["key", "البند", "القيمة"],
    ...PROFILE_FIELDS.map((f) => [f.key, f.label, cellOf(f.kind, doc.profile[f.key])]),
  ];
  const dreams: Cell[][] = [
    [...DREAM_HEADERS],
    ...doc.dreams.map((d) => [
      d.id,
      d.name,
      d.priority,
      DREAM_CATEGORY_AR[d.category],
      toSar(d.target),
      toSar(d.reserved),
      toSar(d.plannedMonthly),
      d.deadline,
      d.postponable ? "نعم" : "لا",
    ]),
  ];
  const wallet: Cell[][] = [
    [...WALLET_HEADERS],
    ...(doc.wallet?.purchases ?? []).map((p) => [
      p.id,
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
    { sheet: SHEET.profile, data: profile },
    { sheet: SHEET.dreams, data: dreams },
    { sheet: SHEET.wallet, data: wallet },
    { sheet: SHEET.ledger, data: ledger },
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

/* ------------------------------------------------------------------------------------------ */
/* Dreams and wallet: rows matched by id. A blank cell keeps the current value (or the default */
/* for a new row); rows missing from the sheet are kept as they are — an import never deletes. */

export interface FieldChange {
  label: string;
  before: string;
  after: string;
}
export interface RowChange {
  id: string;
  name: string;
  status: "add" | "update";
  fields: FieldChange[];
}
export interface ListPreview<T> {
  changes: RowChange[];
  /** The whole list after the import: current rows (updated in place) + new rows at the end. */
  next: T[];
  errors: string[];
}

interface Col<T> {
  key: keyof T & string;
  label: string;
  required?: boolean;
  parse: (c: unknown) => { ok: true; v: unknown } | { ok: false };
  show: (v: unknown) => string;
}

const blank = (c: unknown) => c === null || c === undefined || String(c).trim() === "";
const asText = (c: unknown) => ({ ok: true as const, v: String(c).trim() });
const asKind = (kind: Kind) => (c: unknown) => parseCell(kind, c);
const showText = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : String(v));
const showMoney = (v: unknown) => show("money", v);

const DREAM_COLS: Col<OverviewDream>[] = [
  { key: "name", label: "الحلم", required: true, parse: asText, show: showText },
  {
    key: "priority",
    label: "الأولوية",
    parse: (c) => {
      const s = String(c).trim();
      return /^\d{1,3}$/.test(s) && Number(s) >= 1 ? { ok: true, v: Number(s) } : { ok: false };
    },
    show: showText,
  },
  {
    key: "category",
    label: "التصنيف",
    parse: (c) => {
      const s = String(c).trim();
      const cats = Object.keys(DREAM_CATEGORY_AR) as DreamCategory[];
      const hit = cats.find((k) => k === s || DREAM_CATEGORY_AR[k] === s);
      return hit ? { ok: true, v: hit } : { ok: false };
    },
    show: (v) => DREAM_CATEGORY_AR[v as DreamCategory] ?? "—",
  },
  {
    key: "target",
    label: "المبلغ المستهدف",
    required: true,
    parse: (c) => {
      const r = parseCell("money", c);
      return r.ok && (r.v as Halalas) > 0n ? r : { ok: false };
    },
    show: showMoney,
  },
  { key: "reserved", label: "المحجوز", parse: asKind("money"), show: showMoney },
  { key: "plannedMonthly", label: "الشهري المخطط", parse: asKind("money"), show: showMoney },
  { key: "deadline", label: "الموعد", required: true, parse: asKind("date"), show: showText },
  {
    key: "postponable",
    label: "قابل للتأجيل",
    parse: (c) => {
      const s = String(c).trim();
      return s === "نعم"
        ? { ok: true, v: true }
        : s === "لا"
          ? { ok: true, v: false }
          : { ok: false };
    },
    show: (v) => (v ? "نعم" : "لا"),
  },
];

const WALLET_COLS: Col<WalletPurchase>[] = [
  { key: "date", label: "التاريخ", required: true, parse: asKind("date"), show: showText },
  { key: "item", label: "البند", required: true, parse: asText, show: showText },
  { key: "category", label: "الفئة", parse: asText, show: showText },
  {
    key: "amount",
    label: "المبلغ",
    required: true,
    parse: (c) => {
      const r = parseCell("money", c);
      return r.ok && (r.v as Halalas) > 0n ? r : { ok: false };
    },
    show: showMoney,
  },
  { key: "note", label: "ملاحظة", parse: asText, show: showText },
];

function previewList<T extends { id: string }>(
  rows: unknown[][],
  current: readonly T[],
  cols: Col<T>[],
  opts: {
    newId: () => string;
    nameOf: (t: Partial<T>) => string;
    /** Natural key for rows exported before the id column existed. */
    naturalKey: (t: Partial<T>) => string;
    defaults: (current: readonly T[], added: number) => Omit<T, "id">;
    check?: (t: T) => string | null;
  },
): ListPreview<T> {
  const header = (rows[0] ?? []).map((h) => String(h ?? "").trim());
  const at = (label: string) => header.indexOf(label);
  const idCol = at(ID);
  const errors: string[] = [];
  const missing = cols.filter((c) => c.required && at(c.label) < 0).map((c) => c.label);
  if (missing.length) {
    errors.push(`أعمدة ناقصة: ${missing.map((m) => `«${m}»`).join("، ")}`);
    return { changes: [], next: [...current], errors };
  }
  const next = [...current];
  const byId = new Map(current.map((t, i) => [t.id, i]));
  const byNatural = new Map<string, number>();
  for (const [i, t] of current.entries()) {
    const k = opts.naturalKey(t);
    byNatural.set(k, byNatural.has(k) ? -1 : i); // -1: ambiguous, never matched
  }
  const seen = new Set<string>();
  const changes: RowChange[] = [];
  let added = 0;

  rows.slice(1).forEach((row, r) => {
    const line = r + 2;
    if (row.every(blank)) return;
    const vals: Partial<T> = {};
    const bad: string[] = [];
    for (const c of cols) {
      const i = at(c.label);
      const cell = i < 0 ? null : row[i];
      if (blank(cell)) continue;
      const p = c.parse(cell);
      if (p.ok) (vals as Record<string, unknown>)[c.key] = p.v;
      else bad.push(c.label);
    }
    if (bad.length) {
      errors.push(`السطر ${line}: قيمة غير صالحة في ${bad.map((b) => `«${b}»`).join("، ")}`);
      return;
    }
    const rawId = idCol < 0 || blank(row[idCol]) ? "" : String(row[idCol]).trim();
    let idx = rawId ? byId.get(rawId) : undefined;
    if (!rawId && cols.filter((c) => c.required).every((c) => vals[c.key] !== undefined)) {
      const n = byNatural.get(opts.naturalKey(vals));
      if (n !== undefined && n >= 0) idx = n;
    }
    const id = idx !== undefined ? current[idx]!.id : rawId || opts.newId();
    if (seen.has(id)) {
      errors.push(`السطر ${line}: الصف مكرر في الملف`);
      return;
    }
    seen.add(id);

    if (idx !== undefined) {
      const before = current[idx]!;
      const after = { ...before, ...vals } as T;
      const why = opts.check?.(after);
      if (why) return void errors.push(`السطر ${line}: ${why}`);
      const fields = cols
        .map((c) => ({
          label: c.label,
          before: c.show(before[c.key]),
          after: c.show(after[c.key]),
        }))
        .filter((f) => f.before !== f.after);
      if (fields.length) {
        next[idx] = after;
        changes.push({ id, name: opts.nameOf(after), status: "update", fields });
      }
      return;
    }
    const missingHere = cols.filter((c) => c.required && vals[c.key] === undefined);
    if (missingHere.length) {
      errors.push(
        `السطر ${line}: صف جديد ينقصه ${missingHere.map((c) => `«${c.label}»`).join("، ")}`,
      );
      return;
    }
    const row2 = { ...opts.defaults(current, added), ...vals, id } as T;
    const why = opts.check?.(row2);
    if (why) return void errors.push(`السطر ${line}: ${why}`);
    added++;
    next.push(row2);
    changes.push({
      id,
      name: opts.nameOf(row2),
      status: "add",
      fields: cols
        .map((c) => ({ label: c.label, before: "—", after: c.show(row2[c.key]) }))
        .filter((f) => f.after !== "—"),
    });
  });
  return { changes, next, errors };
}

export function previewDreamsImport(
  rows: unknown[][],
  current: readonly OverviewDream[],
  newId: () => string,
): ListPreview<OverviewDream> {
  return previewList(rows, current, DREAM_COLS, {
    newId,
    nameOf: (d) => d.name ?? "",
    naturalKey: (d) => d.name ?? "",
    defaults: (cur, added) => ({
      name: "",
      priority: Math.max(0, ...cur.map((d) => d.priority)) + added + 1,
      category: "other",
      target: ZERO,
      reserved: ZERO,
      plannedMonthly: ZERO,
      deadline: "",
      postponable: true,
      achievedAt: null,
    }),
  });
}

export function previewWalletImport(
  rows: unknown[][],
  current: readonly WalletPurchase[],
  newId: () => string,
  bounds: { from: string; to: string },
): ListPreview<WalletPurchase> {
  return previewList(rows, current, WALLET_COLS, {
    newId,
    nameOf: (p) => p.item ?? "",
    naturalKey: (p) => `${p.date}|${p.item}|${p.amount}`,
    defaults: () => ({ date: "", item: "", category: "", amount: ZERO }),
    check: (p) =>
      p.date < bounds.from
        ? "تاريخ قبل بداية صندوق الدلع"
        : p.date > bounds.to
          ? "لا يمكن تسجيل مشتريات مستقبلية"
          : null,
  });
}
