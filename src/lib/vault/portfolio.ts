/** Investment-account actions on the vault. Every write is validated by replaying the whole ledger. */
import {
  foldLedger,
  LedgerError,
  type LedgerEvent,
  type LedgerState,
} from "@/lib/finance-engine/ledger";
import type { Halalas } from "@/lib/finance-engine/money";
import type { QuoteDTO } from "@/lib/market/provider";
import type { VaultId } from "@/lib/prefs/store";
import type { LinkCheck, StoredEvent, StoredQuote, VaultDoc } from "./model";
import { updateVault } from "./store";

type Draft = LedgerEvent extends infer E
  ? E extends LedgerEvent
    ? Omit<E, "id" | "idempotencyKey">
    : never
  : never;

/** Date order, then entry order — so a back-dated entry is checked where it really happened. */
export function orderedEvents(events: readonly StoredEvent[]): StoredEvent[] {
  return [...events].sort((a, b) =>
    a.date !== b.date
      ? a.date < b.date
        ? -1
        : 1
      : a.createdAt < b.createdAt
        ? -1
        : a.createdAt > b.createdAt
          ? 1
          : 0,
  );
}

export function replay(doc: Pick<VaultDoc, "ledger">): LedgerState {
  return foldLedger(doc.ledger.opening, orderedEvents(doc.ledger.events));
}

export function withEvent(doc: VaultDoc, e: StoredEvent): VaultDoc {
  if (doc.ledger.events.some((x) => x.idempotencyKey === e.idempotencyKey)) return doc; // double submit
  const next = { ...doc, ledger: { ...doc.ledger, events: [...doc.ledger.events, e] } };
  replay(next); // throws LedgerError when the entry would break the books
  return next;
}

export function reversalOf(
  doc: VaultDoc,
  targetId: string,
  date: string,
  key: string,
  now: string,
): StoredEvent {
  const target = doc.ledger.events.find((e) => e.id === targetId);
  if (!target || target.kind === "reversal") throw new LedgerError("unknown_reversal", targetId);
  if (doc.ledger.events.some((e) => e.kind === "reversal" && e.reverses === targetId))
    throw new LedgerError("unknown_reversal", `${targetId} already reversed`);
  return {
    id: key,
    idempotencyKey: key,
    date,
    kind: "reversal",
    reverses: targetId,
    createdAt: now,
  };
}

export async function postEvent(id: VaultId, draft: Draft, key: string, note?: string) {
  const now = new Date().toISOString();
  const e = {
    ...draft,
    id: key,
    idempotencyKey: key,
    createdAt: now,
    ...(note ? { note } : {}),
  } as StoredEvent;
  await updateVault(id, (doc) => withEvent(doc, e));
}

export async function reverseEvent(id: VaultId, targetId: string, date: string, key: string) {
  const now = new Date().toISOString();
  await updateVault(id, (doc) => withEvent(doc, reversalOf(doc, targetId, date, key, now)));
}

/**
 * Manual price "as of" a calendar day in Riyadh, stamped at noon Riyadh (09:00 UTC).
 * A price dated today but entered before noon is stamped "now" instead, so it is
 * never read as future-dated (and so stale).
 */
export function manualQuote(
  symbol: string,
  price: string,
  date: string,
  currency: "SAR" | "USD",
  now: Date = new Date(),
): StoredQuote {
  const noon = `${date}T09:00:00.000Z`;
  const nowIso = now.toISOString();
  const todayRiyadh = new Date(now.getTime() + 3 * 3_600_000).toISOString().slice(0, 10);
  const early = date === todayRiyadh && noon > nowIso;
  return {
    symbol,
    price,
    currency,
    observedAt: early ? nowIso : noon,
    source: "إدخال يدوي",
    kind: "manual",
  };
}

/** Keeps whichever quote is newer; failed (missing) live results never erase a known price. */
export function mergeQuotes(cur: Record<string, StoredQuote>, incoming: readonly QuoteDTO[]) {
  const next = { ...cur };
  for (const q of incoming) {
    if (q.status !== "ok" || q.price === null || q.observedAt === null) continue;
    const old = next[q.symbol];
    if (old && old.observedAt >= q.observedAt) continue;
    next[q.symbol] = {
      symbol: q.symbol,
      price: q.price,
      currency: q.currency,
      observedAt: q.observedAt,
      source: q.source,
      kind: "live",
    };
  }
  return next;
}

export async function saveQuote(id: VaultId, q: StoredQuote) {
  await updateVault(id, (doc) => ({ ...doc, quotes: { ...doc.quotes, [q.symbol]: q } }));
}

export async function saveLiveQuotes(id: VaultId, dtos: readonly QuoteDTO[]) {
  await updateVault(id, (doc) => ({ ...doc, quotes: mergeQuotes(doc.quotes, dtos) }));
}

export async function saveLinkCheck(
  id: VaultId,
  productId: string,
  result: LinkCheck["result"],
  date: string,
) {
  await updateVault(id, (doc) => ({
    ...doc,
    linkChecks: { ...doc.linkChecks, [productId]: { checkedAt: date, result } },
  }));
}

export async function syncInvestments(id: VaultId, value: Halalas) {
  await updateVault(id, (doc) => ({ ...doc, profile: { ...doc.profile, investments: value } }));
}
