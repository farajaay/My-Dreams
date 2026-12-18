/**
 * Portfolio marking, investor cash flows, DCA schedules and settlement chains (workbook sheets 24–27).
 * A missing price is never treated as zero: the holding is shown as «unvalued» and totals say so.
 */
import { D, type Dec } from "./decimal";
import type { VenueCalendar, SettlementStep } from "./calendar";
import type { LedgerEvent, LedgerState } from "./ledger";
import { dec, roundHalalas, sub, sum, ZERO, type Halalas } from "./money";
import { isQuoteStale, type Quote } from "./quotes";
import type { CashFlow } from "./xirr";

export type PriceStatus = "fresh" | "stale" | "missing" | "fx_missing";

export const FX_USD_SAR = "USD/SAR";

export interface MarkedHolding {
  symbol: string;
  units: Dec;
  cost: Halalas;
  avgCost: Halalas;
  status: PriceStatus;
  /** SAR per unit in halalas (after FX), or null when no usable price. */
  markHalalas: Halalas | null;
  observedAt: string | null;
  value: Halalas | null;
  unrealized: Halalas | null;
  weight: Dec | null;
}

export interface MarkedPortfolio {
  holdings: MarkedHolding[];
  /** Sum of holdings that have a price (fresh or stale). */
  valuedMarketValue: Halalas;
  costOfValued: Halalas;
  unvalued: string[];
  anyStale: boolean;
  /** True only when every holding has a price. */
  complete: boolean;
}

function toSarHalalas(q: Quote, fx: Quote | undefined, now: Date, maxAgeHours: number) {
  if (q.price === null) return { status: "missing" as const, mark: null };
  const p = new D(q.price);
  if (!p.isFinite() || p.lte(0)) return { status: "missing" as const, mark: null };
  let stale = isQuoteStale(q, now, maxAgeHours);
  let sarPrice = p;
  if (q.currency !== "SAR") {
    if (!fx || fx.price === null) return { status: "fx_missing" as const, mark: null };
    const rate = new D(fx.price);
    if (!rate.isFinite() || rate.lte(0)) return { status: "fx_missing" as const, mark: null };
    stale = stale || isQuoteStale(fx, now, maxAgeHours);
    sarPrice = p.times(rate);
  }
  return {
    status: stale ? ("stale" as const) : ("fresh" as const),
    mark: roundHalalas(sarPrice.times(100)),
  };
}

export function markPortfolio(
  state: LedgerState,
  quotes: ReadonlyMap<string, Quote>,
  now: Date,
  maxAgeHours = 24,
): MarkedPortfolio {
  const fx = quotes.get(FX_USD_SAR);
  const rows: MarkedHolding[] = [];
  for (const [symbol, pos] of state.positions) {
    const q = quotes.get(symbol);
    const r = q
      ? toSarHalalas(q, fx, now, maxAgeHours)
      : { status: "missing" as const, mark: null };
    const value = r.mark === null ? null : roundHalalas(pos.units.times(dec(r.mark)));
    rows.push({
      symbol,
      units: pos.units,
      cost: pos.cost,
      avgCost: pos.units.isZero() ? ZERO : roundHalalas(dec(pos.cost).div(pos.units)),
      status: r.status,
      markHalalas: r.mark,
      observedAt: q?.observedAt ?? null,
      value,
      unrealized: value === null ? null : sub(value, pos.cost),
      weight: null,
    });
  }
  const valued = rows.filter((h) => h.value !== null);
  const valuedMarketValue = sum(valued.map((h) => h.value!));
  const complete = valued.length === rows.length;
  for (const h of rows) {
    if (h.value !== null && complete && valuedMarketValue > 0n)
      h.weight = dec(h.value).div(dec(valuedMarketValue));
  }
  rows.sort((a, b) => ((b.value ?? -1n) > (a.value ?? -1n) ? 1 : -1));
  return {
    holdings: rows,
    valuedMarketValue,
    costOfValued: sum(valued.map((h) => h.cost)),
    unvalued: rows.filter((h) => h.value === null).map((h) => h.symbol),
    anyStale: rows.some((h) => h.status === "stale"),
    complete,
  };
}

/**
 * Investor-view flows for XIRR: deposits are money in (negative), withdrawals money out (positive),
 * and the closing value (cash + valued holdings) is the final positive flow on `asOf`.
 * The opening balance counts as money put in on the first event's date (it was not free money).
 * Reversed events and internal transfers are ignored. Dividends/fees stay inside the account.
 */
export function investorFlows(
  events: readonly LedgerEvent[],
  closingValue: Halalas,
  asOf: string,
  opening: Halalas = ZERO,
): CashFlow[] {
  const reversed = new Set(events.flatMap((e) => (e.kind === "reversal" ? [e.reverses] : [])));
  const flows: CashFlow[] = [];
  const firstDate = events.reduce<string | null>(
    (m, e) => (m === null || e.date < m ? e.date : m),
    null,
  );
  if (opening > 0n) flows.push({ date: firstDate ?? asOf, amount: -opening as Halalas });
  for (const e of events) {
    if (reversed.has(e.id)) continue;
    if (e.kind === "deposit") flows.push({ date: e.date, amount: -e.amount as Halalas });
    if (e.kind === "withdrawal") flows.push({ date: e.date, amount: e.amount });
  }
  flows.push({ date: asOf, amount: closingValue });
  return flows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export interface DcaTranche {
  n: number;
  date: string;
  amount: Halalas;
}

function addMonthsIso(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

/** Equal tranches every `everyMonths`; remainder halalas go to the earliest tranches. Sum is exact. */
export function dcaSchedule(
  total: Halalas,
  tranches: number,
  startDate: string,
  everyMonths = 1,
): DcaTranche[] {
  if (!Number.isInteger(tranches) || tranches < 1 || tranches > 120)
    throw new RangeError("tranches must be an integer between 1 and 120");
  if (total <= 0n) throw new RangeError("total must be positive");
  const n = BigInt(tranches);
  const base = total / n;
  const rem = total % n;
  return Array.from({ length: tranches }, (_, i) => ({
    n: i + 1,
    date: addMonthsIso(startDate, i * everyMonths),
    amount: (base + (BigInt(i) < rem ? 1n : 0n)) as Halalas,
  }));
}

export type SettlementType =
  | "instant_bank"
  | "term_deposit"
  | "nav_redemption"
  | "custom_windows"
  | "tadawul_t2"
  | "bank_quote"
  | "us_t1"
  | "ucits_t2";

export type ChainResult =
  | { status: "ok"; chain: SettlementStep[] }
  | { status: "unsupported"; reason: "custom_windows" | "no_calendar" };

/** Maps a product's settlement type to calendar steps. Lag days come from the product record. */
export function settlementChain(
  type: SettlementType,
  lagDays: number,
  cals: { tadawul: VenueCalendar; saudi_banks: VenueCalendar; us_markets: VenueCalendar },
): ChainResult {
  switch (type) {
    case "custom_windows":
      return { status: "unsupported", reason: "custom_windows" };
    case "ucits_t2":
      return { status: "unsupported", reason: "no_calendar" };
    case "tadawul_t2":
      return { status: "ok", chain: [{ calendar: cals.tadawul, lagDays, label: "تسوية تداول" }] };
    case "us_t1":
      return {
        status: "ok",
        chain: [{ calendar: cals.us_markets, lagDays, label: "تسوية السوق الأمريكي" }],
      };
    case "instant_bank":
    case "term_deposit":
    case "bank_quote":
    case "nav_redemption":
      return {
        status: "ok",
        chain: [
          {
            calendar: cals.saudi_banks,
            lagDays,
            label: type === "nav_redemption" ? "استرداد الوحدات" : "تحويل بنكي",
          },
        ],
      };
  }
}
