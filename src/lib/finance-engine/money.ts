/**
 * Canonical money representation: integer halalas (1 SAR = 100 halalas) as bigint.
 * Pure module — no I/O, no DOM.
 */
import { D, type Dec, type DecInput } from "./decimal";

export type Halalas = bigint & { readonly __brand: "Halalas" };

export const halalas = (value: bigint): Halalas => value as Halalas;
export const ZERO = halalas(0n);

/** Exact SAR → halalas. Accepts "425000", "1234.5", 19.99. Rejects sub-halala precision. */
export function sar(value: DecInput): Halalas {
  const h = new D(value).times(100);
  if (!h.isInteger()) throw new RangeError(`Sub-halala precision is not allowed: ${String(value)}`);
  return halalas(BigInt(h.toFixed(0)));
}

/** Integer halalas from JSON (number). Rejects non-integers and unsafe integers. */
export function fromJsonHalalas(n: number): Halalas {
  if (!Number.isSafeInteger(n)) throw new RangeError(`Invalid halalas value: ${n}`);
  return halalas(BigInt(n));
}

/** Round a Decimal amount *in halalas* to an integer halala (half-up). */
export function roundHalalas(d: Dec): Halalas {
  return halalas(BigInt(d.toDecimalPlaces(0, D.ROUND_HALF_UP).toFixed(0)));
}

/** Round a Decimal amount in halalas UP (ceiling) — used for "required" amounts. */
export function ceilHalalas(d: Dec): Halalas {
  return halalas(BigInt(d.toDecimalPlaces(0, D.ROUND_CEIL).toFixed(0)));
}

export const dec = (h: Halalas | bigint): Dec => new D(h.toString());

/** Halalas → SAR as exact Decimal (for display/tests). */
export const toSar = (h: Halalas): Dec => dec(h).div(100);

export function sum(values: readonly Halalas[]): Halalas {
  return halalas(values.reduce<bigint>((acc, v) => acc + v, 0n));
}
export const add = (a: Halalas, b: Halalas): Halalas => halalas(a + b);
export const sub = (a: Halalas, b: Halalas): Halalas => halalas(a - b);
export const neg = (a: Halalas): Halalas => halalas(-a);
export const mulInt = (a: Halalas, n: number | bigint): Halalas => halalas(a * BigInt(n));
export const min = (a: Halalas, b: Halalas): Halalas => (a < b ? a : b);
export const max = (a: Halalas, b: Halalas): Halalas => (a > b ? a : b);
export const clampZero = (a: Halalas): Halalas => max(a, ZERO);

/** Percentage change (a→b) as a Decimal fraction, or null when the base is zero/negative. */
export function changeRatio(from: Halalas, to: Halalas): Dec | null {
  if (from <= 0n) return null;
  return dec(to - from).div(dec(from));
}

/** Share of a part within a total, clamped 0..1; null when total ≤ 0. */
export function shareOf(part: Halalas, total: Halalas): Dec | null {
  if (total <= 0n) return null;
  return D.min(1, D.max(0, dec(part).div(dec(total))));
}

/** Whole months covered by a reserve given a monthly need (floor). */
export function monthsCovered(reserve: Halalas, monthlyNeed: Halalas): number | null {
  if (monthlyNeed <= 0n) return null;
  return Number(reserve / monthlyNeed);
}
