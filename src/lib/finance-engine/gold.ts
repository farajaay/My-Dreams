/**
 * ذهبي ومجوهراتي — jewellery vs investment bullion (workbook sheet 10 parity).
 * VAT: jewellery 15% on metal + making charge. Investment gold of ≥ 99% purity is treated as
 * qualifying (0%) per ZATCA guidance — the invoice must confirm it; otherwise 15% applies.
 */
import { D, type Dec, type DecInput } from "./decimal";
import { add, dec, roundHalalas, sub, sum, type Halalas } from "./money";

export const STANDARD_VAT = "0.15";
export const INVESTMENT_GOLD_MIN_PURITY = "0.99";

export interface GoldInput {
  kind: "jewelry" | "bullion";
  grams: DecInput;
  karat: DecInput; // out of 24
  /** Verified price of ONE gram of pure (24K) gold, in SAR. */
  pricePerPureGram: DecInput;
  makingCharge: Halalas;
  /** Dealer buy-back discount, e.g. 0.03. */
  dealerDiscount: DecInput;
  storage: Halalas;
}

export interface GoldResult {
  purity: Dec;
  pureGrams: Dec;
  metalValue: Halalas;
  vatRate: Dec;
  vat: Halalas;
  totalCost: Halalas;
  instantBuyback: Halalas;
  liquidationGap: Halalas;
  /** Pure-gram price at which selling back recovers the full cost. */
  breakEvenPerPureGram: Dec | null;
}

export function goldPurchase(g: GoldInput): GoldResult {
  const karat = new D(g.karat);
  if (karat.lte(0) || karat.gt(24)) throw new RangeError("karat must be in (0, 24]");
  const purity = karat.div(24);
  const pureGrams = new D(g.grams).times(purity);
  const metalValue = roundHalalas(pureGrams.times(new D(g.pricePerPureGram)).times(100));
  const vatRate =
    g.kind === "bullion" && purity.gte(INVESTMENT_GOLD_MIN_PURITY) ? new D(0) : new D(STANDARD_VAT);
  const vat = roundHalalas(dec(add(metalValue, g.makingCharge)).times(vatRate));
  const totalCost = sum([metalValue, g.makingCharge, vat, g.storage]);
  const keep = new D(1).minus(new D(g.dealerDiscount));
  const instantBuyback = roundHalalas(dec(metalValue).times(keep));
  const denom = pureGrams.times(keep);
  return {
    purity,
    pureGrams,
    metalValue,
    vatRate,
    vat,
    totalCost,
    instantBuyback,
    liquidationGap: sub(instantBuyback, totalCost),
    breakEvenPerPureGram: denom.gt(0) ? dec(totalCost).div(100).div(denom) : null,
  };
}
