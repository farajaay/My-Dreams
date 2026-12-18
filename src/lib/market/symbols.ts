/** Quote symbols the app may request. Derived from the verified product registry — nothing else passes. */
import products from "@/data/kit/saudi-products.json";

import { FX_USD_SAR } from "@/lib/finance-engine/portfolio";

export { FX_USD_SAR };
export const GOLD_SAR_GRAM = "XAU_SAR_G";
export const TROY_OUNCE_GRAMS = "31.1034768";

export interface SymbolInfo {
  symbol: string;
  currency: "SAR" | "USD";
  /** Provider request parameters (Twelve Data `symbol` / `exchange`). To be confirmed on first live key. */
  provider: { symbol: string; exchange?: string } | "derived_gold";
}

const fromRegistry: SymbolInfo[] = products.products
  .filter((p) => p.liveQuoteSymbol)
  .map((p) => {
    const s = p.liveQuoteSymbol!;
    if (s === GOLD_SAR_GRAM)
      return { symbol: s, currency: "SAR", provider: "derived_gold" } as const;
    if (s.endsWith(".SR"))
      return {
        symbol: s,
        currency: "SAR",
        provider: { symbol: s.slice(0, -3), exchange: "Tadawul" },
      } as const;
    if (s.endsWith(".L"))
      return {
        symbol: s,
        currency: "USD",
        provider: { symbol: s.slice(0, -2), exchange: "LSE" },
      } as const;
    return {
      symbol: s,
      currency: p.currency === "USD" ? "USD" : "SAR",
      provider: { symbol: s },
    } as const;
  });

export const SYMBOLS: ReadonlyMap<string, SymbolInfo> = new Map(
  [
    ...fromRegistry,
    { symbol: FX_USD_SAR, currency: "SAR", provider: { symbol: "USD/SAR" } } as SymbolInfo,
  ].map((s) => [s.symbol, s]),
);

export const isAllowedSymbol = (s: string) => SYMBOLS.has(s);
