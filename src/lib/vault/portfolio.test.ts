import { describe, expect, it } from "vitest";
import { LedgerError } from "@/lib/finance-engine/ledger";
import { sar } from "@/lib/finance-engine/money";
import { isQuoteStale } from "@/lib/finance-engine/quotes";
import { demoVault, emptyVault, type StoredEvent } from "./model";
import { manualQuote, mergeQuotes, replay, reversalOf, withEvent } from "./portfolio";

const now = "2026-12-18T09:00:00.000Z";
const dep = (key: string, date: string, amount: number): StoredEvent => ({
  id: key,
  idempotencyKey: key,
  date,
  kind: "deposit",
  amount: sar(amount),
  createdAt: now,
});

describe("vault ledger actions", () => {
  it("demo ledger replays to the audit figures (realized 93, dividends 150)", () => {
    const s = replay(demoVault(now));
    expect(s.realized).toBe(sar(93));
    expect(s.dividends).toBe(sar(150));
    expect(s.positions.get("9403.SR")?.units.toString()).toBe("80");
  });

  it("rejects a sale that would oversell and ignores a double submit", () => {
    const doc = demoVault(now);
    const sell: StoredEvent = {
      id: "s",
      idempotencyKey: "s",
      date: "2026-12-01",
      kind: "sell",
      symbol: "9403.SR",
      units: "81",
      unitPrice: sar(50),
      fee: sar(0),
      createdAt: now,
    };
    expect(() => withEvent(doc, sell)).toThrow(LedgerError);
    const once = withEvent(doc, dep("k", "2026-12-01", 10));
    expect(withEvent(once, dep("k", "2026-12-01", 10)).ledger.events).toHaveLength(
      once.ledger.events.length,
    );
  });

  it("checks a back-dated entry where it happened", () => {
    let doc = emptyVault("personal", now);
    doc = withEvent(doc, dep("a", "2026-12-10", 100));
    const early: StoredEvent = {
      id: "w",
      idempotencyKey: "w",
      date: "2026-12-01",
      kind: "withdrawal",
      amount: sar(50),
      createdAt: now,
    };
    expect(() => withEvent(doc, early)).toThrow(/negative/);
  });

  it("reverses once and refuses a reversal that breaks the books", () => {
    let doc = emptyVault("personal", now);
    doc = withEvent(doc, dep("a", "2026-12-01", 100));
    doc = withEvent(doc, reversalOf(doc, "a", "2026-12-02", "r1", now));
    expect(replay(doc).cash).toBe(sar(0));
    expect(() => reversalOf(doc, "a", "2026-12-02", "r2", now)).toThrow(LedgerError);
    const demo = demoVault(now);
    expect(() => withEvent(demo, reversalOf(demo, "tx-1", "2026-12-18", "r", now))).toThrow(
      /negative/,
    );
  });

  it("merges live quotes without erasing known prices or replacing newer ones", () => {
    const cur = { "9403.SR": manualQuote("9403.SR", "54", "2026-12-18", "SAR") };
    const merged = mergeQuotes(cur, [
      {
        symbol: "9403.SR",
        status: "missing",
        price: null,
        currency: "SAR",
        observedAt: null,
        source: "x",
      },
      {
        symbol: "9412.SR",
        status: "ok",
        price: "30",
        currency: "SAR",
        observedAt: "2026-12-17T12:00:00.000Z",
        source: "x",
      },
    ]);
    expect(merged["9403.SR"]!.price).toBe("54");
    expect(merged["9412.SR"]!.kind).toBe("live");
    const older = mergeQuotes(cur, [
      {
        symbol: "9403.SR",
        status: "ok",
        price: "1",
        currency: "SAR",
        observedAt: "2026-01-01T00:00:00.000Z",
        source: "x",
      },
    ]);
    expect(older["9403.SR"]!.price).toBe("54");
  });
});

describe("manualQuote", () => {
  it("stamps a past day at noon Riyadh", () => {
    const q = manualQuote("9403.SR", "54", "2026-12-17", "SAR", new Date(now));
    expect(q.observedAt).toBe("2026-12-17T09:00:00.000Z");
  });

  it("never stamps today's price in the future (00:30 Riyadh)", () => {
    const at = new Date("2026-12-18T21:30:00.000Z"); // 2026-12-19 00:30 in Riyadh
    const q = manualQuote("9403.SR", "55", "2026-12-19", "SAR", at);
    expect(q.observedAt).toBe(at.toISOString());
    expect(isQuoteStale(q, at)).toBe(false);
  });
});
