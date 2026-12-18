/** Typed access to the kit's synthetic demo vault, calendars and audit fixtures (test & demo use only). */
import raw from "@/data/kit/demo-vault-and-tests.json";
import type { VenueCalendar } from "./calendar";
import { categoryFromArabic, type Dream } from "./dreams";
import type { LedgerEvent } from "./ledger";
import { fromJsonHalalas } from "./money";

export const KIT = raw;

export function fixtureExpected(id: string): Record<string, number | boolean> {
  const f = raw.auditTestFixtures.find((x) => x.id === id);
  if (!f) throw new Error(`Unknown fixture ${id}`);
  return f.expected as unknown as Record<string, number | boolean>;
}

export function demoDreams(): Dream[] {
  return raw.demoVault.dreams.map((d) => ({
    id: d.id,
    name: d.nameAr,
    priority: d.priority,
    category: categoryFromArabic(d.category),
    target: fromJsonHalalas(d.currentPriceHalalas),
    reserved: fromJsonHalalas(d.allocatedHalalas),
    plannedMonthly: fromJsonHalalas(d.plannedMonthlyHalalas),
    deadline: d.targetDate,
    postponable: d.postponable,
  }));
}

export function kitCalendar(
  id: "tadawul" | "saudi_banks" | "us_markets",
  validFrom = "2026-01-01",
): VenueCalendar {
  const v = raw.marketCalendars.venues[id];
  return {
    id,
    timezone: v.timezone,
    weekendDays: v.weekendDays,
    holidays: v.holidays,
    cutoffLocal: v.cutoffLocal,
    validFrom,
    validThrough: raw.marketCalendars.validThrough,
  };
}

/** Demo investment-account ledger: small synthetic opening cash (SAR 1,000) + the kit events. */
export const DEMO_LEDGER_OPENING = fromJsonHalalas(100_000);

export function demoLedgerEvents(): LedgerEvent[] {
  const H = fromJsonHalalas;
  return raw.demoVault.transactions.map((t): LedgerEvent => {
    const base = { id: t.id, idempotencyKey: t.id, date: t.date };
    if (t.kind === "buy" || t.kind === "sell")
      return {
        ...base,
        kind: t.kind,
        symbol: t.symbol!,
        units: String(t.units),
        unitPrice: H(t.unitPriceHalalas!),
        fee: H(t.feeHalalas),
      };
    if (t.kind === "dividend")
      return { ...base, kind: "dividend", symbol: t.symbol!, amount: H(t.amountHalalas!) };
    if (t.kind === "internal_transfer")
      return {
        ...base,
        kind: "internal_transfer",
        amount: H(t.amountHalalas!),
        from: "الحساب الجاري",
        to: "حساب الادخار",
      };
    return { ...base, kind: "deposit", amount: H(t.amountHalalas!) };
  });
}
