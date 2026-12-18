"use client";

import type { Dec } from "@/lib/finance-engine/decimal";
import { Money } from "@/components/ui/Money";
import type { Halalas } from "@/lib/finance-engine/money";
import { formatPercent } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";

export function MaybeMoney({
  value,
  size = "sm",
}: {
  value: Halalas | null;
  size?: "sm" | "md" | "lg";
}) {
  return value === null ? (
    <span className="text-taupe">غير مُدخل بعد</span>
  ) : (
    <Money value={value} size={size} />
  );
}

export function Pct({ value, digits = 1 }: { value: Dec | null; digits?: number }) {
  const { numerals } = usePrefs();
  return value === null ? (
    <span className="text-taupe">—</span>
  ) : (
    <span className="num">{formatPercent(value, numerals, digits)}</span>
  );
}

export const LAB_BACK = { href: "/lab", label: "المختبر والإعدادات" };

/** «افتراض تقديري» tag: every return, volatility or shock figure is hers to edit, never a fact. */
export function AssumptionTag() {
  return (
    <span className="rounded-full border border-champagne bg-petal px-2 py-0.5 text-xs font-semibold text-plum">
      افتراض تقديري
    </span>
  );
}
