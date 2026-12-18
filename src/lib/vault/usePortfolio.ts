"use client";

import { useMemo } from "react";
import { LedgerError, type LedgerState } from "@/lib/finance-engine/ledger";
import { add } from "@/lib/finance-engine/money";
import { investorFlows, markPortfolio } from "@/lib/finance-engine/portfolio";
import type { Quote } from "@/lib/finance-engine/quotes";
import { xirr } from "@/lib/finance-engine/xirr";
import { todayRiyadh } from "@/lib/format/date";
import { orderedEvents, replay } from "./portfolio";
import { useVault } from "./store";

export const STALE_HOURS = 24;

export function usePortfolio() {
  const { id, entry } = useVault();
  const asOf = todayRiyadh();
  return useMemo(() => {
    if (entry.status !== "ready") return { id, status: entry.status, asOf } as const;
    const doc = entry.doc;
    const events = orderedEvents(doc.ledger.events);
    let state: LedgerState | null = null;
    let error: string | null = null;
    try {
      state = replay(doc);
    } catch (e) {
      error = e instanceof LedgerError ? e.code : "invalid";
    }
    const quotes = new Map<string, Quote>(Object.entries(doc.quotes));
    const marked = state ? markPortfolio(state, quotes, new Date(), STALE_HOURS) : null;
    const closing = state && marked?.complete ? add(state.cash, marked.valuedMarketValue) : null;
    const ret =
      closing !== null ? xirr(investorFlows(events, closing, asOf, doc.ledger.opening)) : null;
    const reversed = new Set(events.flatMap((e) => (e.kind === "reversal" ? [e.reverses] : [])));
    return {
      id,
      status: "ready",
      asOf,
      doc,
      events,
      reversed,
      state,
      error,
      marked,
      closing,
      xirr: ret,
    } as const;
  }, [id, entry, asOf]);
}
