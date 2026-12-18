/** Quote freshness and order sizing. Exact unit sizing is BLOCKED on stale or missing prices. */
import { D, type Dec, type DecInput } from "./decimal";
import { dec, roundHalalas, sub, type Halalas } from "./money";

export interface Quote {
  symbol: string;
  /** Price per unit in the quote currency (major units, high precision). */
  price: DecInput | null;
  currency: "SAR" | "USD";
  observedAt: string; // ISO timestamp
  source: string;
}

export function quoteAgeHours(q: Quote, now: Date): number {
  return (now.getTime() - new Date(q.observedAt).getTime()) / 3_600_000;
}

export function isQuoteStale(q: Quote, now: Date, maxAgeHours = 24): boolean {
  if (q.price === null) return true;
  const age = quoteAgeHours(q, now);
  return !Number.isFinite(age) || age < 0 || age > maxAgeHours;
}

export type SizingResult =
  | { status: "ok"; units: Dec; gross: Halalas; fee: Halalas; total: Halalas; leftover: Halalas }
  | {
      status: "blocked";
      reason: "stale_quote" | "missing_price" | "invalid_price" | "below_minimum" | "fx_required";
    };

export interface SizingInput {
  budget: Halalas; // SAR
  quote: Quote;
  now: Date;
  feeRate: DecInput; // e.g. 0.0015
  minFee?: Halalas;
  minOrder?: Halalas;
  maxAgeHours?: number;
  /** Units step: 1 for exchange-traded units; funds may allow fractions (e.g. 0.0001). */
  unitStep?: DecInput;
}

export function sizeOrder(s: SizingInput): SizingResult {
  if (s.quote.price === null) return { status: "blocked", reason: "missing_price" };
  if (isQuoteStale(s.quote, s.now, s.maxAgeHours))
    return { status: "blocked", reason: "stale_quote" };
  if (s.quote.currency !== "SAR") return { status: "blocked", reason: "fx_required" };
  const priceH = new D(s.quote.price).times(100);
  if (!priceH.isFinite() || priceH.lte(0)) return { status: "blocked", reason: "invalid_price" };

  const step = new D(s.unitStep ?? 1);
  const feeRate = new D(s.feeRate);
  let units = dec(s.budget)
    .div(priceH.times(feeRate.plus(1)))
    .div(step)
    .floor()
    .times(step);
  const cost = (u: Dec) => {
    const gross = roundHalalas(u.times(priceH));
    let fee = roundHalalas(dec(gross).times(feeRate));
    if (s.minFee !== undefined && fee < s.minFee) fee = s.minFee;
    return { gross, fee, total: (gross + fee) as Halalas };
  };
  let c = cost(units);
  while (units.gt(0) && c.total > s.budget) {
    units = units.minus(step);
    c = cost(units);
  }
  if (units.lte(0) || (s.minOrder !== undefined && c.gross < s.minOrder))
    return { status: "blocked", reason: "below_minimum" };
  return { status: "ok", units, ...c, leftover: sub(s.budget, c.total) };
}
