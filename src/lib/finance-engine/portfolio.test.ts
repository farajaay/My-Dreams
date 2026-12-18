import { describe, expect, it } from "vitest";
import { latestSubmission } from "./calendar";
import { DEMO_LEDGER_OPENING, demoLedgerEvents, kitCalendar } from "./fixtures";
import { foldLedger, type LedgerEvent } from "./ledger";
import { sar, sum } from "./money";
import {
  dcaSchedule,
  FX_USD_SAR,
  investorFlows,
  markPortfolio,
  settlementChain,
} from "./portfolio";
import type { Quote } from "./quotes";
import { xirr } from "./xirr";

const NOW = new Date("2026-12-18T09:00:00Z");
const q = (
  symbol: string,
  price: string | null,
  observedAt: string,
  currency: "SAR" | "USD" = "SAR",
): Quote => ({
  symbol,
  price,
  currency,
  observedAt,
  source: "test",
});

describe("markPortfolio", () => {
  const state = foldLedger(DEMO_LEDGER_OPENING, demoLedgerEvents());

  it("reproduces the audit check with a fresh price (unrealized 312, avg cost 50.10)", () => {
    const m = markPortfolio(
      state,
      new Map([["9403.SR", q("9403.SR", "54", "2026-12-18T08:00:00Z")]]),
      NOW,
    );
    const h = m.holdings[0]!;
    expect(h.status).toBe("fresh");
    expect(h.avgCost).toBe(sar("50.10"));
    expect(h.value).toBe(sar(4320));
    expect(h.unrealized).toBe(sar(312));
    expect(m.complete).toBe(true);
    expect(h.weight?.toString()).toBe("1");
  });

  it("keeps a stale price visible but flags it", () => {
    const m = markPortfolio(
      state,
      new Map([["9403.SR", q("9403.SR", "54", "2026-10-19T12:00:00Z")]]),
      NOW,
    );
    expect(m.holdings[0]!.status).toBe("stale");
    expect(m.anyStale).toBe(true);
    expect(m.valuedMarketValue).toBe(sar(4320));
  });

  it("never values a missing price as zero", () => {
    const m = markPortfolio(state, new Map(), NOW);
    expect(m.holdings[0]!.value).toBeNull();
    expect(m.unvalued).toEqual(["9403.SR"]);
    expect(m.complete).toBe(false);
    const nullPrice = markPortfolio(
      state,
      new Map([["9403.SR", q("9403.SR", null, "2026-12-18T08:00:00Z")]]),
      NOW,
    );
    expect(nullPrice.holdings[0]!.status).toBe("missing");
  });

  it("requires an FX quote for USD prices and converts exactly", () => {
    const usd: LedgerEvent[] = [
      { id: "d", idempotencyKey: "d", date: "2026-12-01", kind: "deposit", amount: sar(10000) },
      {
        id: "b",
        idempotencyKey: "b",
        date: "2026-12-02",
        kind: "buy",
        symbol: "SPUS",
        units: "10",
        unitPrice: sar(150),
        fee: sar(0),
      },
    ];
    const s = foldLedger(sar(0), usd);
    const noFx = markPortfolio(
      s,
      new Map([["SPUS", q("SPUS", "40", "2026-12-18T08:00:00Z", "USD")]]),
      NOW,
    );
    expect(noFx.holdings[0]!.status).toBe("fx_missing");
    const withFx = markPortfolio(
      s,
      new Map([
        ["SPUS", q("SPUS", "40", "2026-12-18T08:00:00Z", "USD")],
        [FX_USD_SAR, q(FX_USD_SAR, "3.75", "2026-12-18T08:00:00Z")],
      ]),
      NOW,
    );
    expect(withFx.holdings[0]!.markHalalas).toBe(sar(150));
    expect(withFx.holdings[0]!.value).toBe(sar(1500));
  });
});

describe("investorFlows + xirr", () => {
  it("uses only external flows and the closing value; ignores reversed events", () => {
    const ev: LedgerEvent[] = [
      { id: "1", idempotencyKey: "1", date: "2026-01-01", kind: "deposit", amount: sar(1000) },
      { id: "2", idempotencyKey: "2", date: "2026-02-01", kind: "deposit", amount: sar(999) },
      { id: "3", idempotencyKey: "3", date: "2026-02-02", kind: "reversal", reverses: "2" },
      {
        id: "4",
        idempotencyKey: "4",
        date: "2026-03-01",
        kind: "internal_transfer",
        amount: sar(5),
        from: "a",
        to: "b",
      },
    ];
    const flows = investorFlows(ev, sar(1100), "2027-01-01");
    expect(flows.map((f) => f.amount)).toEqual([sar(-1000), sar(1100)]);
    const r = xirr(flows);
    expect(r.status).toBe("ok");
    if (r.status === "ok") expect(r.rate).toBeCloseTo(0.1, 6);
  });
});

describe("investorFlows opening balance", () => {
  it("counts the opening balance as money in on the first event date", () => {
    const ev: LedgerEvent[] = [
      {
        id: "1",
        idempotencyKey: "1",
        date: "2026-01-01",
        kind: "dividend",
        symbol: "X",
        amount: sar(0),
      },
    ];
    const flows = investorFlows(ev, sar(1100), "2027-01-01", sar(1000));
    expect(flows[0]).toEqual({ date: "2026-01-01", amount: sar(-1000) });
    const r = xirr(flows);
    expect(r.status === "ok" && r.rate).toBeCloseTo(0.1, 6);
  });
});

describe("dcaSchedule", () => {
  it("splits exactly and clamps month ends", () => {
    const s = dcaSchedule(sar("1000.01"), 3, "2027-01-31");
    expect(sum(s.map((t) => t.amount))).toBe(sar("1000.01"));
    expect(s.map((t) => t.date)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(s[0]!.amount).toBe(sar("333.34"));
  });
  it("rejects nonsense", () => {
    expect(() => dcaSchedule(sar(100), 0, "2027-01-01")).toThrow(RangeError);
    expect(() => dcaSchedule(sar(0), 3, "2027-01-01")).toThrow(RangeError);
  });
});

describe("settlementChain", () => {
  const cals = {
    tadawul: kitCalendar("tadawul"),
    saudi_banks: kitCalendar("saudi_banks"),
    us_markets: kitCalendar("us_markets"),
  };
  it("schedules a Tadawul T+2 sale backwards from a need-by date", () => {
    const c = settlementChain("tadawul_t2", 2, cals);
    expect(c.status).toBe("ok");
    if (c.status !== "ok") return;
    const r = latestSubmission("2027-03-11", c.chain);
    expect(r).not.toBeNull();
    expect(r!.trace.arrives <= "2027-03-11").toBe(true);
    expect(r!.tradeDate < "2027-03-11").toBe(true);
  });
  it("refuses to guess for custom windows and venues without a calendar", () => {
    expect(settlementChain("custom_windows", 5, cals).status).toBe("unsupported");
    expect(settlementChain("ucits_t2", 2, cals).status).toBe("unsupported");
  });
});
