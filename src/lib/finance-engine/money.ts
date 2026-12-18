/**
 * Canonical money representation: integer halalas (1 SAR = 100 halalas) as bigint.
 * Pure module — no I/O, no DOM. Full engine arrives in Milestone 2.
 */
import Decimal from "decimal.js";

export type Halalas = bigint & { readonly __brand: "Halalas" };

export const halalas = (value: bigint): Halalas => value as Halalas;

/** Exact SAR → halalas. Accepts strings like "425000" or "1234.5". Rejects sub-halala precision. */
export function sar(value: string | number): Halalas {
  const d = new Decimal(value);
  const h = d.times(100);
  if (!h.isInteger()) throw new RangeError(`Sub-halala precision is not allowed: ${value}`);
  return halalas(BigInt(h.toFixed(0)));
}

export function sum(values: readonly Halalas[]): Halalas {
  return halalas(values.reduce<bigint>((acc, v) => acc + v, 0n));
}

/** Percentage change (a→b) as a Decimal fraction, or null when the base is zero/negative. */
export function changeRatio(from: Halalas, to: Halalas): Decimal | null {
  if (from <= 0n) return null;
  return new Decimal((to - from).toString()).div(from.toString());
}

/** Share of a part within a total, clamped 0..1; null when total ≤ 0. */
export function shareOf(part: Halalas, total: Halalas): Decimal | null {
  if (total <= 0n) return null;
  return Decimal.min(1, Decimal.max(0, new Decimal(part.toString()).div(total.toString())));
}

/** Whole months covered by a reserve given a monthly need (floor). */
export function monthsCovered(reserve: Halalas, monthlyNeed: Halalas): number | null {
  if (monthlyNeed <= 0n) return null;
  return Number(reserve / monthlyNeed);
}
