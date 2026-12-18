/**
 * Append-only, idempotent ledger. State is a pure fold over events; corrections are reversal
 * events (the reversed event is skipped on replay) — history is never deleted.
 * Deposits/withdrawals are external flows, never profit. Internal transfers never change wealth.
 */
import { D, type Dec } from "./decimal";
import { add, dec, roundHalalas, sub, sum, ZERO, type Halalas } from "./money";

interface Base {
  id: string;
  idempotencyKey: string;
  date: string;
}
export type LedgerEvent =
  | (Base & { kind: "deposit" | "withdrawal" | "fee"; amount: Halalas })
  | (Base & { kind: "internal_transfer"; amount: Halalas; from: string; to: string })
  | (Base & {
      kind: "buy" | "sell";
      symbol: string;
      units: string;
      unitPrice: Halalas;
      fee: Halalas;
    })
  | (Base & { kind: "dividend"; symbol: string; amount: Halalas })
  | (Base & { kind: "reversal"; reverses: string });

export interface Position {
  units: Dec;
  /** Remaining cost basis incl. buy fees. */
  cost: Halalas;
}

export interface LedgerState {
  cash: Halalas;
  positions: Map<string, Position>;
  realized: Halalas;
  dividends: Halalas;
  standaloneFees: Halalas;
  netExternalFlows: Halalas;
}

export class LedgerError extends Error {
  constructor(
    readonly code:
      | "oversell"
      | "negative_cash"
      | "unknown_position"
      | "idempotency_conflict"
      | "unknown_reversal"
      | "invalid",
    message: string,
  ) {
    super(message);
    this.name = "LedgerError";
  }
}

function apply(state: LedgerState, e: LedgerEvent): void {
  switch (e.kind) {
    case "deposit":
      state.cash = add(state.cash, e.amount);
      state.netExternalFlows = add(state.netExternalFlows, e.amount);
      break;
    case "withdrawal":
      state.cash = sub(state.cash, e.amount);
      state.netExternalFlows = sub(state.netExternalFlows, e.amount);
      break;
    case "fee":
      state.cash = sub(state.cash, e.amount);
      state.standaloneFees = add(state.standaloneFees, e.amount);
      break;
    case "internal_transfer":
      break; // owned → owned: no change to totals, counted once
    case "dividend":
      state.cash = add(state.cash, e.amount);
      state.dividends = add(state.dividends, e.amount);
      break;
    case "buy": {
      const units = new D(e.units);
      if (units.lte(0)) throw new LedgerError("invalid", `${e.id}: units must be positive`);
      const gross = roundHalalas(units.times(dec(e.unitPrice)));
      const pos = state.positions.get(e.symbol) ?? { units: new D(0), cost: ZERO };
      state.positions.set(e.symbol, {
        units: pos.units.plus(units),
        cost: sum([pos.cost, gross, e.fee]),
      });
      state.cash = sub(state.cash, add(gross, e.fee));
      break;
    }
    case "sell": {
      const units = new D(e.units);
      const pos = state.positions.get(e.symbol);
      if (!pos) throw new LedgerError("unknown_position", `${e.id}: no position in ${e.symbol}`);
      if (units.lte(0) || units.gt(pos.units))
        throw new LedgerError("oversell", `${e.id}: selling more than held`);
      const released = roundHalalas(dec(pos.cost).times(units).div(pos.units));
      const proceeds = sub(roundHalalas(units.times(dec(e.unitPrice))), e.fee);
      state.realized = add(state.realized, sub(proceeds, released));
      state.cash = add(state.cash, proceeds);
      const left = pos.units.minus(units);
      if (left.isZero()) state.positions.delete(e.symbol);
      else state.positions.set(e.symbol, { units: left, cost: sub(pos.cost, released) });
      break;
    }
    case "reversal":
      break;
  }
  if (state.cash < 0n)
    throw new LedgerError("negative_cash", `${e.id}: spendable cash would become negative`);
}

export function foldLedger(opening: Halalas, events: readonly LedgerEvent[]): LedgerState {
  const reversed = new Set(
    events.filter((e) => e.kind === "reversal").map((e) => (e as { reverses: string }).reverses),
  );
  const state: LedgerState = {
    cash: opening,
    positions: new Map(),
    realized: ZERO,
    dividends: ZERO,
    standaloneFees: ZERO,
    netExternalFlows: ZERO,
  };
  for (const e of events) if (!reversed.has(e.id)) apply(state, e);
  return state;
}

const fingerprint = (e: LedgerEvent) => {
  const rest: Record<string, unknown> = { ...e };
  delete rest.id;
  return JSON.stringify(rest, (_, v: unknown) => (typeof v === "bigint" ? `${v}n` : v));
};

export class Ledger {
  private readonly events: LedgerEvent[] = [];
  private readonly byKey = new Map<string, LedgerEvent>();

  constructor(readonly opening: Halalas) {}

  /** Post an event atomically. Same key + same payload → no-op; same key + different payload → conflict. */
  post(e: LedgerEvent): { replayed: boolean; state: LedgerState } {
    const prior = this.byKey.get(e.idempotencyKey);
    if (prior) {
      if (fingerprint(prior) !== fingerprint(e)) {
        throw new LedgerError(
          "idempotency_conflict",
          `key ${e.idempotencyKey} reused with a different payload`,
        );
      }
      return { replayed: true, state: this.state() };
    }
    if (e.kind === "reversal" && !this.events.some((x) => x.id === e.reverses)) {
      throw new LedgerError("unknown_reversal", `${e.id}: nothing to reverse`);
    }
    const state = foldLedger(this.opening, [...this.events, e]); // throws before committing
    this.events.push(e);
    this.byKey.set(e.idempotencyKey, e);
    return { replayed: false, state };
  }

  state(): LedgerState {
    return foldLedger(this.opening, this.events);
  }

  history(): readonly LedgerEvent[] {
    return this.events;
  }
}

export interface Valuation {
  marketValue: Halalas;
  costBasis: Halalas;
  unrealized: Halalas;
  totalProfit: Halalas;
  netWorth: Halalas;
  weights: Map<string, Dec>;
}

/** marks: price per unit in halalas. otherAssets: valued outside the ledger (e.g. gold). */
export function valuate(
  state: LedgerState,
  marks: ReadonlyMap<string, Halalas>,
  otherAssets: Halalas = ZERO,
): Valuation {
  const values = new Map<string, Halalas>();
  for (const [sym, pos] of state.positions) {
    const mark = marks.get(sym);
    if (mark === undefined) throw new LedgerError("invalid", `missing price for ${sym}`);
    values.set(sym, roundHalalas(pos.units.times(dec(mark))));
  }
  const marketValue = sum([...values.values()]);
  const costBasis = sum([...state.positions.values()].map((p) => p.cost));
  const unrealized = sub(marketValue, costBasis);
  const weights = new Map<string, Dec>();
  for (const [sym, v] of values)
    weights.set(sym, marketValue > 0n ? dec(v).div(dec(marketValue)) : new D(0));
  return {
    marketValue,
    costBasis,
    unrealized,
    totalProfit: sub(sum([state.realized, unrealized, state.dividends]), state.standaloneFees),
    netWorth: sum([state.cash, marketValue, otherAssets]),
    weights,
  };
}
