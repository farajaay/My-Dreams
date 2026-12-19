"use client";

import type { VaultId } from "@/lib/prefs/store";
import type { VaultDoc } from "@/lib/vault/model";
import { replay, saveLiveQuotes } from "@/lib/vault/portfolio";
import type { QuotesResponse } from "./provider";
import { FX_USD_SAR, isAllowedSymbol, SYMBOLS } from "./symbols";

export type RefreshOutcome =
  | { kind: "not_configured" }
  | { kind: "offline" }
  | { kind: "none_needed" }
  | { kind: "done"; updated: number; failed: number };

/** Fetch read-only market prices for the given ledger symbols (non-listed products are skipped). */
export async function refreshQuotes(
  id: VaultId,
  symbols: readonly string[],
): Promise<RefreshOutcome> {
  const wanted = symbols.filter(isAllowedSymbol);
  if (wanted.some((s) => SYMBOLS.get(s)?.currency === "USD")) wanted.push(FX_USD_SAR);
  if (wanted.length === 0) return { kind: "none_needed" };
  let body: QuotesResponse;
  try {
    const res = await fetch(`/api/quotes?symbols=${encodeURIComponent(wanted.join(","))}`, {
      cache: "no-store",
    });
    if (!res.ok) return { kind: "offline" };
    body = (await res.json()) as QuotesResponse;
  } catch {
    return { kind: "offline" };
  }
  if (!body.configured) return { kind: "not_configured" };
  await saveLiveQuotes(id, body.quotes);
  const updated = body.quotes.filter((q) => q.status === "ok").length;
  return { kind: "done", updated, failed: body.quotes.length - updated };
}

export const REFRESH_MESSAGE: Record<RefreshOutcome["kind"], string> = {
  not_configured: "التحديث المباشر غير مفعّل على هذا الخادم — يمكنكِ إدخال السعر يدوياً مع تاريخه.",
  offline: "تعذّر الاتصال الآن. أسعاركِ السابقة باقية كما هي مع تاريخها.",
  none_needed: "لا توجد حيازات مدرجة تحتاج سعراً مباشراً.",
  done: "",
};

/** Refresh prices for every symbol this vault currently holds (an unreadable ledger holds none). */
export function refreshVaultQuotes(id: VaultId, doc: VaultDoc): Promise<RefreshOutcome> {
  let held: string[] = [];
  try {
    held = [...replay(doc).positions.keys()];
  } catch {
    held = [];
  }
  return refreshQuotes(id, held);
}
