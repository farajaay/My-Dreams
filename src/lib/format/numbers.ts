import Decimal from "decimal.js";
import type { Halalas } from "@/lib/finance-engine/money";

export type NumeralSystem = "arab" | "latn";

const ARABIC_INDIC = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"] as const;

/** Convert Western digits to Arabic-Indic (or leave as-is). */
export function localizeDigits(text: string, numerals: NumeralSystem): string {
  if (numerals === "latn") return text;
  return text
    .replace(/(?<=\d)\.(?=\d)/g, "٫")
    .replace(/(?<=\d),(?=\d{3})/g, "٬")
    .replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)] ?? d);
}

/** Normalize any Arabic-Indic / Eastern-Arabic digits typed by the user to Western digits. */
export function normalizeDigits(text: string): string {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٬،]/g, ",")
    .replace(/٫/g, ".");
}

function separators(numerals: NumeralSystem) {
  return numerals === "arab" ? { group: "٬", decimal: "٫" } : { group: ",", decimal: "." };
}

function groupDigits(intDigits: string, group: string): string {
  return intDigits.replace(/\B(?=(\d{3})+(?!\d))/g, group);
}

export interface FormattedMoney {
  sign: "" | "−";
  whole: string;
  fraction: string;
  decimalSeparator: string;
  currency: string;
  /** Full plain string, e.g. "٤٢٥٬٠٠٠٫٠٠ ر.س" */
  text: string;
}

/** Format integer halalas exactly (no floating point). Always two decimals. */
export function formatMoney(value: Halalas, numerals: NumeralSystem): FormattedMoney {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const riyals = (abs / 100n).toString();
  const hal = (abs % 100n).toString().padStart(2, "0");
  const { group, decimal } = separators(numerals);
  const whole = localizeDigits(groupDigits(riyals, group), numerals);
  const fraction = localizeDigits(hal, numerals);
  const sign = negative ? "−" : "";
  const currency = "ر.س";
  return {
    sign,
    whole,
    fraction,
    decimalSeparator: decimal,
    currency,
    text: `${sign}${whole}${decimal}${fraction} ${currency}`,
  };
}

/** Format a Decimal fraction (0.042) as a percent string ("٤٫٢٪"). */
export function formatPercent(ratio: Decimal, numerals: NumeralSystem, digits = 1): string {
  const pct = ratio.times(100).toFixed(digits);
  const { decimal } = separators(numerals);
  const raw = pct.replace(".", decimal).replace("-", "−");
  return `${localizeDigits(raw, numerals)}٪`;
}

export function formatInteger(n: number | bigint, numerals: NumeralSystem): string {
  const { group } = separators(numerals);
  const s = n.toString();
  const neg = s.startsWith("-");
  return (neg ? "−" : "") + localizeDigits(groupDigits(neg ? s.slice(1) : s, group), numerals);
}
