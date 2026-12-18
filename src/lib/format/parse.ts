import { sar, type Halalas } from "@/lib/finance-engine/money";
import { normalizeDigits } from "./numbers";

export type ParseResult<T> = { ok: true; value: T | null } | { ok: false; error: string };

/** Parse a SAR amount typed in Arabic or Western digits. Empty → null («غير مُدخل»), "0" → 0. */
export function parseMoney(
  input: string,
  opts: { allowNegative?: boolean } = {},
): ParseResult<Halalas> {
  const t = normalizeDigits(input).replace(/[,\s]/g, "").replace(/ر\.?س/g, "");
  if (t === "") return { ok: true, value: null };
  const re = opts.allowNegative ? /^-?\d+(\.\d{1,2})?$/ : /^\d+(\.\d{1,2})?$/;
  if (!re.test(t)) return { ok: false, error: "اكتبي مبلغاً صحيحاً بحد أقصى خانتين بعد الفاصلة" };
  return { ok: true, value: sar(t) };
}

export function parseInteger(input: string, min = 0, max = 1200): ParseResult<number> {
  const t = normalizeDigits(input).trim();
  if (t === "") return { ok: true, value: null };
  if (!/^\d+$/.test(t)) return { ok: false, error: "اكتبي رقماً صحيحاً" };
  const n = Number(t);
  if (n < min || n > max) return { ok: false, error: `القيمة بين ${min} و${max}` };
  return { ok: true, value: n };
}

export function parsePercent(input: string): ParseResult<string> {
  const t = normalizeDigits(input).replace(/[٪%\s]/g, "");
  if (t === "") return { ok: true, value: null };
  if (!/^-?\d+(\.\d+)?$/.test(t)) return { ok: false, error: "اكتبي نسبة مثل 4 أو 2.5" };
  const n = Number(t);
  if (n <= -100 || n > 100) return { ok: false, error: "النسبة بين −100 و100" };
  return { ok: true, value: String(n / 100) };
}

/** Halalas → plain editable string ("1234.5" → "1234.50"). */
export function moneyToInput(h: Halalas | null): string {
  if (h === null) return "";
  const neg = h < 0n;
  const a = neg ? -h : h;
  return `${neg ? "-" : ""}${a / 100n}.${(a % 100n).toString().padStart(2, "0")}`.replace(
    /\.00$/,
    "",
  );
}

/** Plain positive decimal (grams, unit prices) kept as an exact string. */
export function parseDecimal(input: string): ParseResult<string> {
  const t = normalizeDigits(input).replace(/[,\s]/g, "");
  if (t === "") return { ok: true, value: null };
  if (!/^\d+(\.\d+)?$/.test(t)) return { ok: false, error: "اكتبي رقماً مثل 12.5" };
  return { ok: true, value: t };
}
