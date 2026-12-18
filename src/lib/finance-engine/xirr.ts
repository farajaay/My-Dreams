/**
 * Money-weighted return (XIRR, actual/365). Performance statistic → float64 is acceptable here.
 * Validates signs and ordering and refuses to answer when more than one root exists.
 */
import { daysBetween } from "./calendar";
import type { Halalas } from "./money";

export interface CashFlow {
  date: string;
  /** From the investor's view: money in = negative, money out / final value = positive. */
  amount: Halalas;
}

export type XirrResult =
  | { status: "ok"; rate: number; residualHalalas: number }
  | {
      status: "unavailable";
      reason: "too_few_flows" | "same_sign" | "unsorted" | "multiple_roots" | "no_root";
    };

export function xirr(flows: readonly CashFlow[]): XirrResult {
  if (flows.length < 2) return { status: "unavailable", reason: "too_few_flows" };
  for (let i = 1; i < flows.length; i++) {
    if (flows[i]!.date < flows[i - 1]!.date) return { status: "unavailable", reason: "unsorted" };
  }
  const hasNeg = flows.some((f) => f.amount < 0n);
  const hasPos = flows.some((f) => f.amount > 0n);
  if (!hasNeg || !hasPos) return { status: "unavailable", reason: "same_sign" };

  const t0 = flows[0]!.date;
  const pts = flows.map((f) => ({ t: daysBetween(t0, f.date) / 365, a: Number(f.amount) }));
  const npv = (r: number) => pts.reduce((s, p) => s + p.a / Math.pow(1 + r, p.t), 0);

  // Scan for sign changes of NPV across a wide grid to detect multiple roots.
  const grid: number[] = [];
  for (let r = -0.99; r <= 10; r += r < 1 ? 0.005 : 0.05) grid.push(r);
  const brackets: [number, number][] = [];
  for (let i = 1; i < grid.length; i++) {
    const a = npv(grid[i - 1]!);
    const b = npv(grid[i]!);
    if (a === 0) brackets.push([grid[i - 1]!, grid[i - 1]!]);
    else if (Math.sign(a) !== Math.sign(b)) brackets.push([grid[i - 1]!, grid[i]!]);
  }
  if (brackets.length === 0) return { status: "unavailable", reason: "no_root" };
  if (brackets.length > 1) return { status: "unavailable", reason: "multiple_roots" };

  let [lo, hi] = brackets[0]!;
  for (let i = 0; i < 200 && hi - lo > 1e-14; i++) {
    const mid = (lo + hi) / 2;
    if (Math.sign(npv(mid)) === Math.sign(npv(lo))) lo = mid;
    else hi = mid;
  }
  const rate = (lo + hi) / 2;
  return { status: "ok", rate, residualHalalas: Math.abs(npv(rate)) };
}
