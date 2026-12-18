/** Typed view over the verified product registry (kit data). */
import data from "@/data/kit/saudi-products.json";
import type { SettlementType } from "@/lib/finance-engine/portfolio";

export type Product = (typeof data.products)[number] & { settlementType: SettlementType };
export const PRODUCTS = data.products as Product[];
export const REGISTRY_VERIFIED_AT = data.verifiedAt;
export const SOURCES = data.verifiedSources;

/** Ledger symbol: the exchange symbol when one exists, otherwise the product id (NAV funds, accounts). */
export const ledgerSymbol = (p: Product) => p.liveQuoteSymbol ?? p.id;
export const productBySymbol = (s: string) => PRODUCTS.find((p) => ledgerSymbol(p) === s);
export const symbolLabel = (s: string) => productBySymbol(s)?.nameAr ?? s;

export const CATEGORY_AR: Record<string, string> = {
  savings: "حسابات ادخار",
  money_market: "صناديق أسواق النقد",
  gov_sukuk: "صكوك حكومية",
  sukuk_fund: "صناديق صكوك",
  multi_asset: "صناديق متنوعة",
  saudi_equity: "أسهم سعودية",
  global_equity: "أسهم عالمية",
  gold: "ذهب",
  income_reit: "دخل وعقار",
};

/** Owner review is due 30 days after the last verification or link check. */
export function reviewDue(lastIso: string, todayIso: string, days = 30): boolean {
  const ms = Date.parse(`${todayIso}T00:00:00Z`) - Date.parse(`${lastIso.slice(0, 10)}T00:00:00Z`);
  return ms > days * 86_400_000;
}
