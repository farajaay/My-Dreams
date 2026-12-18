"use client";

import type { Halalas } from "@/lib/finance-engine/money";
import { formatMoney } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";

interface Props {
  value: Halalas;
  size?: "hero" | "lg" | "md" | "sm";
  className?: string;
}

const sizes = {
  hero: { whole: "text-[1.9rem] sm:text-[2.1rem] font-extrabold", frac: "text-xl", cur: "text-lg" },
  lg: { whole: "text-2xl font-bold", frac: "text-base", cur: "text-base" },
  md: { whole: "text-lg font-semibold", frac: "text-sm", cur: "text-sm" },
  sm: { whole: "text-sm font-semibold", frac: "text-xs", cur: "text-xs" },
} as const;

/** Exact SAR amount from integer halalas. Blurred by the privacy shield; screen readers hear «مبلغ مخفي». */
export function Money({ value, size = "md", className = "" }: Props) {
  const { numerals, privacy } = usePrefs();
  const f = formatMoney(value, numerals);
  const s = sizes[size];
  return (
    <span className={`inline-flex items-baseline gap-1 ${className}`}>
      {privacy && <span className="sr-only">مبلغ مخفي</span>}
      <span
        className="money num whitespace-nowrap"
        aria-hidden={privacy || undefined}
        data-testid="money"
      >
        <bdi dir="ltr">
          <span className={s.whole}>
            {f.sign}
            {f.whole}
          </span>
          <span className={`${s.frac} text-taupe`}>
            {f.decimalSeparator}
            {f.fraction}
          </span>
        </bdi>{" "}
        <span className={`${s.cur} font-semibold`}>{f.currency}</span>
      </span>
    </span>
  );
}
