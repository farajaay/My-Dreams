import { describe, expect, it } from "vitest";
import {
  addBusinessDays,
  CalendarExpiredError,
  latestSubmission,
  type VenueCalendar,
} from "./calendar";
import { KIT, kitCalendar } from "./fixtures";
import { Ledger, LedgerError, valuate, type LedgerEvent } from "./ledger";
import { fromJsonHalalas, sar, toSar, ZERO } from "./money";
import { project } from "./projection";
import { isQuoteStale } from "./quotes";
import { monthlyRate, realReturn } from "./rates";
import { rolloverSchedule } from "./wallet";
import { xirr } from "./xirr";

const H = fromJsonHalalas;

function demoLedger() {
  const l = new Ledger(sar(100000)); // confirmed cash; 15k investments + 5k gold held outside the ledger
  for (const t of KIT.demoVault.transactions) {
    const base = { id: t.id, idempotencyKey: t.id, date: t.date };
    let e: LedgerEvent;
    if (t.kind === "buy" || t.kind === "sell") {
      e = {
        ...base,
        kind: t.kind,
        symbol: t.symbol!,
        units: String(t.units),
        unitPrice: H(t.unitPriceHalalas!),
        fee: H(t.feeHalalas),
      };
    } else if (t.kind === "dividend") {
      e = { ...base, kind: "dividend", symbol: t.symbol!, amount: H(t.amountHalalas!) };
    } else if (t.kind === "internal_transfer") {
      e = {
        ...base,
        kind: "internal_transfer",
        amount: H(t.amountHalalas!),
        from: "current",
        to: "savings",
      };
    } else {
      e = { ...base, kind: "deposit", amount: H(t.amountHalalas!) };
    }
    l.post(e);
  }
  return l;
}

describe("ledger — audit report demo verification", () => {
  it("reproduces avg cost 50.10, realized 93, unrealized 312, profit 555, net worth 125,555", () => {
    const l = demoLedger();
    const s = l.state();
    const pos = s.positions.get("9403.SR")!;
    expect(pos.units.toString()).toBe("80");
    expect(toSar(pos.cost).toString()).toBe("4008");
    expect(toSar(s.realized).toString()).toBe("93");
    const v = valuate(s, new Map([["9403.SR", sar(54)]]), sar(20000));
    expect(toSar(v.unrealized).toString()).toBe("312");
    expect(toSar(v.totalProfit).toString()).toBe("555");
    expect(v.netWorth).toBe(sar(125555));
    expect(s.netExternalFlows).toBe(sar(5000)); // deposit is a flow, not profit
  });

  it("is idempotent and rejects key reuse with a different payload", () => {
    const l = demoLedger();
    const before = l.state().cash;
    const replay = l.post({
      id: "tx-1-again",
      idempotencyKey: "tx-1",
      date: "2026-09-15",
      kind: "deposit",
      amount: sar(5000),
    });
    expect(replay.replayed).toBe(true);
    expect(l.state().cash).toBe(before);
    expect(() =>
      l.post({
        id: "x",
        idempotencyKey: "tx-1",
        date: "2026-09-15",
        kind: "deposit",
        amount: sar(6000),
      }),
    ).toThrow(LedgerError);
  });

  it("rejects oversells and negative cash without committing", () => {
    const l = demoLedger();
    const n = l.history().length;
    expect(() =>
      l.post({
        id: "s",
        idempotencyKey: "s",
        date: "2026-11-01",
        kind: "sell",
        symbol: "9403.SR",
        units: "81",
        unitPrice: sar(54),
        fee: ZERO,
      }),
    ).toThrow(/selling more/);
    expect(() =>
      l.post({
        id: "w",
        idempotencyKey: "w",
        date: "2026-11-01",
        kind: "withdrawal",
        amount: sar(1_000_000),
      }),
    ).toThrow(/negative/);
    expect(l.history()).toHaveLength(n);
  });

  it("corrects by reversal — history is kept, effect is removed", () => {
    const l = demoLedger();
    l.post({
      id: "fee-1",
      idempotencyKey: "fee-1",
      date: "2026-11-02",
      kind: "fee",
      amount: sar(25),
    });
    const withFee = l.state().cash;
    l.post({
      id: "rev-1",
      idempotencyKey: "rev-1",
      date: "2026-11-03",
      kind: "reversal",
      reverses: "fee-1",
    });
    expect(l.state().cash).toBe(withFee + sar(25));
    expect(l.history().map((e) => e.id)).toContain("fee-1");
  });

  it("internal transfers never change wealth", () => {
    const l = new Ledger(sar(1000));
    l.post({
      id: "t",
      idempotencyKey: "t",
      date: "2026-12-01",
      kind: "internal_transfer",
      amount: sar(500),
      from: "a",
      to: "b",
    });
    expect(valuate(l.state(), new Map()).netWorth).toBe(sar(1000));
  });
});

describe("XIRR", () => {
  it("audit: 120k open, +5k after 15 days, 125,555 after 109 days ≈ 1.503% annual", () => {
    const r = xirr([
      { date: "2026-08-31", amount: sar(-120000) },
      { date: "2026-09-15", amount: sar(-5000) },
      { date: "2026-12-18", amount: sar(125555) },
    ]);
    expect(r.status).toBe("ok");
    if (r.status === "ok") {
      expect((r.rate * 100).toFixed(2)).toBe("1.50");
      expect(Math.abs(r.rate * 100 - 1.503)).toBeLessThan(0.002);
      expect(r.residualHalalas).toBeLessThan(1);
    }
  });

  it("handles negative returns", () => {
    const r = xirr([
      { date: "2026-01-01", amount: sar(-10000) },
      { date: "2027-01-01", amount: sar(9000) },
    ]);
    expect(r.status === "ok" && r.rate.toFixed(4)).toBe("-0.1000");
  });

  it("refuses multiple roots, same-sign and unsorted flows", () => {
    const multi = xirr([
      { date: "2026-01-01", amount: sar(-1000) },
      { date: "2027-01-01", amount: sar(2300) },
      { date: "2028-01-01", amount: sar(-1320) },
    ]);
    expect(multi).toEqual({ status: "unavailable", reason: "multiple_roots" });
    expect(
      xirr([
        { date: "2026-01-01", amount: sar(-1) },
        { date: "2026-02-01", amount: sar(-1) },
      ]),
    ).toMatchObject({ reason: "same_sign" });
    expect(
      xirr([
        { date: "2026-02-01", amount: sar(-1) },
        { date: "2026-01-01", amount: sar(2) },
      ]),
    ).toMatchObject({ reason: "unsorted" });
  });
});

describe("rates & projection edge cases", () => {
  it("monthly rate is the effective 12th root, not r/12", () => {
    expect(monthlyRate("0.12").toFixed(10)).toBe("0.0094887929");
    expect(() => monthlyRate(-1)).toThrow();
  });
  it("real return and missing inflation", () => {
    expect(realReturn("0.06", "0.02")!.toFixed(6)).toBe("0.039216");
    expect(realReturn("0.06", null)).toBeNull();
  });
  it("zero contributions and negative returns", () => {
    const p = project({
      start: sar(10000),
      monthlyContribution: ZERO,
      monthlyWithdrawal: ZERO,
      annualRate: "-0.2",
      months: 12,
    });
    expect(p.final).toBe(sar(8000));
    expect(p.depletionMonth).toBeNull();
  });
});

describe("calendars", () => {
  const leap: VenueCalendar = {
    id: "x",
    timezone: "Asia/Riyadh",
    weekendDays: [5, 6],
    holidays: [],
    cutoffLocal: "15:00",
    validFrom: "2028-01-01",
    validThrough: "2028-12-31",
  };
  it("handles leap day", () => {
    expect(addBusinessDays("2028-02-28", 1, leap)).toBe("2028-02-29");
  });
  it("rejects expired or incomplete calendars", () => {
    expect(() => addBusinessDays("2027-12-30", 3, kitCalendar("tadawul"))).toThrow(
      CalendarExpiredError,
    );
  });
  it("bank-only holidays shift the transfer but not the trade", () => {
    const bank: VenueCalendar = { ...kitCalendar("saudi_banks"), holidays: ["2027-03-10"] };
    const plan = latestSubmission("2027-03-11", [
      { calendar: kitCalendar("tadawul"), lagDays: 2, label: "T+2" },
      { calendar: bank, lagDays: 1, label: "bank" },
    ])!;
    // Trade Sun 03-07 → settles Tue 03-09 → transfer Wed 03-10 is a bank holiday → arrives Thu 03-11.
    expect(plan.tradeDate).toBe("2027-03-07");
    expect(plan.trace.arrives).toBe("2027-03-11");
  });
});

describe("enjoyment wallet rollover & quotes", () => {
  it("rolls unspent money forward for 12 months and never goes negative", () => {
    const spend = [650, 0, 0, 5000, 0, 0, 0, 0, 0, 0, 0, 0].map((n) => sar(n));
    const rows = rolloverSchedule(sar(2000), sar(900), spend);
    expect(rows[0]!.closing).toBe(sar(2250));
    expect(rows[2]!.closing).toBe(sar(4050));
    expect(rows[3]!.closing).toBe(ZERO);
    expect(rows[3]!.balanced).toBe(false);
    expect(rows[11]!.closing).toBe(sar(7200));
  });
  it("treats future-dated and missing-price quotes as stale", () => {
    const now = new Date("2026-12-18T09:00:00Z");
    expect(
      isQuoteStale(
        { symbol: "A", price: null, currency: "SAR", observedAt: now.toISOString(), source: "x" },
        now,
      ),
    ).toBe(true);
    expect(
      isQuoteStale(
        {
          symbol: "A",
          price: "1",
          currency: "SAR",
          observedAt: "2026-12-19T09:00:00Z",
          source: "x",
        },
        now,
      ),
    ).toBe(true);
  });
});
