/**
 * Today's mix by asset class, from the ledger's marked holdings. Mixed products (multi-asset funds,
 * income/REIT funds) and symbols outside the registry are listed apart: we never guess their split.
 */
import type { AssetClass } from "@/lib/finance-engine/lab";
import { add, ZERO, type Halalas } from "@/lib/finance-engine/money";
import type { MarkedHolding } from "@/lib/finance-engine/portfolio";
import { productBySymbol } from "@/lib/market/products";

export const CATEGORY_CLASS: Record<string, AssetClass | null> = {
  savings: "cash",
  money_market: "cash",
  gov_sukuk: "sukuk",
  sukuk_fund: "sukuk",
  saudi_equity: "equity",
  global_equity: "equity",
  gold: "gold",
  multi_asset: null,
  income_reit: null,
};

export function classOfSymbol(symbol: string): AssetClass | null {
  const p = productBySymbol(symbol);
  return p ? (CATEGORY_CLASS[p.category] ?? null) : null;
}

export interface CurrentMix {
  values: Record<AssetClass, Halalas>;
  unclassified: { symbol: string; value: Halalas }[];
  /** Holdings with no usable price: left out, so the mix is partial. */
  unvalued: string[];
}

/** Ledger cash and free cash count as cash: they follow the same strategy as the holdings. */
export function currentMix(holdings: readonly MarkedHolding[], cash: Halalas): CurrentMix {
  const values: Record<AssetClass, Halalas> = { cash, sukuk: ZERO, equity: ZERO, gold: ZERO };
  const unclassified: CurrentMix["unclassified"] = [];
  const unvalued: string[] = [];
  for (const h of holdings) {
    if (h.value === null) {
      unvalued.push(h.symbol);
      continue;
    }
    if (h.value <= 0n) continue;
    const c = classOfSymbol(h.symbol);
    if (c) values[c] = add(values[c], h.value);
    else unclassified.push({ symbol: h.symbol, value: h.value });
  }
  return { values, unclassified, unvalued };
}
