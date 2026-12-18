/**
 * Server-only quote fetching. Prices travel as decimal STRINGS; a failure is `missing`, never 0.
 * observedAt is the provider's own timestamp (not the request time), so staleness is honest.
 */
import { D } from "@/lib/finance-engine/decimal";
import { FX_USD_SAR, GOLD_SAR_GRAM, SYMBOLS, TROY_OUNCE_GRAMS, type SymbolInfo } from "./symbols";

export interface QuoteDTO {
  symbol: string;
  status: "ok" | "missing";
  price: string | null;
  currency: "SAR" | "USD";
  observedAt: string | null;
  source: string;
  reason?: "not_configured" | "provider_error" | "invalid_price" | "not_allowed";
}

export interface QuotesResponse {
  configured: boolean;
  fetchedAt: string;
  quotes: QuoteDTO[];
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
const SOURCE = "Twelve Data";
const BASE = "https://api.twelvedata.com/quote";

const missing = (info: SymbolInfo, reason: QuoteDTO["reason"]): QuoteDTO => ({
  symbol: info.symbol,
  status: "missing",
  price: null,
  currency: info.currency,
  observedAt: null,
  source: SOURCE,
  reason,
});

interface Raw {
  price: string;
  observedAt: string;
}

async function fetchRaw(
  p: { symbol: string; exchange?: string },
  key: string,
  f: Fetch,
): Promise<Raw | null> {
  const u = new URL(BASE);
  u.searchParams.set("symbol", p.symbol);
  if (p.exchange) u.searchParams.set("exchange", p.exchange);
  u.searchParams.set("apikey", key);
  const res = await f(u.toString(), { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;
  const j = (await res.json()) as Record<string, unknown>;
  if (j.status === "error") return null;
  const close = typeof j.close === "string" ? j.close : null;
  const ts = typeof j.timestamp === "number" ? j.timestamp : Number(j.timestamp);
  if (!close || !Number.isFinite(ts) || ts <= 0) return null;
  const d = new D(close);
  if (!d.isFinite() || d.lte(0)) return null;
  return { price: d.toString(), observedAt: new Date(ts * 1000).toISOString() };
}

export async function getQuotes(
  symbols: readonly string[],
  apiKey: string | undefined,
  f: Fetch = fetch,
  now = new Date(),
): Promise<QuotesResponse> {
  const wanted = [...new Set(symbols)].slice(0, 12);
  const infos = wanted.map((s) => SYMBOLS.get(s)).filter((x): x is SymbolInfo => !!x);
  if (!apiKey)
    return {
      configured: false,
      fetchedAt: now.toISOString(),
      quotes: infos.map((i) => missing(i, "not_configured")),
    };

  const cache = new Map<string, Promise<Raw | null>>();
  const raw = (p: { symbol: string; exchange?: string }) => {
    const k = `${p.symbol}@${p.exchange ?? ""}`;
    if (!cache.has(k))
      cache.set(
        k,
        fetchRaw(p, apiKey, f).catch(() => null),
      );
    return cache.get(k)!;
  };

  const quotes = await Promise.all(
    infos.map(async (info): Promise<QuoteDTO> => {
      if (info.provider === "derived_gold") {
        const [xau, fx] = await Promise.all([
          raw({ symbol: "XAU/USD" }),
          raw({ symbol: FX_USD_SAR }),
        ]);
        if (!xau || !fx) return missing(info, "provider_error");
        const perGram = new D(xau.price).times(fx.price).div(TROY_OUNCE_GRAMS).toDecimalPlaces(4);
        return {
          symbol: GOLD_SAR_GRAM,
          status: "ok",
          price: perGram.toString(),
          currency: "SAR",
          observedAt: xau.observedAt < fx.observedAt ? xau.observedAt : fx.observedAt,
          source: `${SOURCE} (XAU/USD × USD/SAR ÷ ${TROY_OUNCE_GRAMS} غ)`,
        };
      }
      const r = await raw(info.provider);
      if (!r) return missing(info, "provider_error");
      return {
        symbol: info.symbol,
        status: "ok",
        price: r.price,
        currency: info.currency,
        observedAt: r.observedAt,
        source: SOURCE,
      };
    }),
  );
  return { configured: true, fetchedAt: now.toISOString(), quotes };
}
