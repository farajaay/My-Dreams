import { localizeDigits, type NumeralSystem } from "./numbers";

/** Today's date in Asia/Riyadh as "YYYY-MM-DD". */
export function todayRiyadh(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

const MONTHS_AR = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export function formatDateAr(iso: string, numerals: NumeralSystem): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return localizeDigits(`${d} ${MONTHS_AR[m - 1]} ${y}`, numerals);
}

export function monthLabelAr(yyyyMm: string, numerals: NumeralSystem): string {
  const [y, m] = yyyyMm.split("-").map(Number) as [number, number];
  return localizeDigits(`${MONTHS_AR[m - 1]} ${y}`, numerals);
}

export function addMonthsIso(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, last));
  return t.toISOString().slice(0, 10);
}

export function monthsAr(n: number, numerals: NumeralSystem): string {
  const k = localizeDigits(String(n), numerals);
  if (n === 0) return "هذا الشهر";
  if (n === 1) return "شهر واحد";
  if (n === 2) return "شهران";
  if (n <= 10) return `${k} أشهر`;
  return `${k} شهراً`;
}
