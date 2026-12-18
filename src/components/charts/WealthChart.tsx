"use client";

import dynamic from "next/dynamic";
import { halalas, type Halalas } from "@/lib/finance-engine/money";
import { addMonthsIso, monthLabelAr } from "@/lib/format/date";
import { formatMoney, localizeDigits } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";

const WealthPlot = dynamic(() => import("./plots/WealthPlot"), { ssr: false });

interface Props {
  points: { month: number; value: Halalas }[];
  asOf: string;
  caption: string;
}

/** Projection only — labelled as such. Never shows invented history. */
export function WealthChart({ points, asOf, caption }: Props) {
  const { numerals } = usePrefs();
  const data = points.map((p) => ({
    m: p.month,
    label: monthLabelAr(addMonthsIso(asOf, p.month).slice(0, 7), numerals),
    sar: Number(p.value / 100n),
    h: p.value.toString(),
  }));
  const compact = (n: number) =>
    localizeDigits(n >= 1000 ? `${Math.round(n / 1000)}` : `${n}`, numerals) +
    (n >= 1000 ? " ألف" : "");
  return (
    <figure className="flex flex-col gap-2">
      <div className="money h-56 w-full sm:h-64" dir="ltr" aria-hidden>
        <WealthPlot data={data} compact={compact} numerals={numerals} />
      </div>
      <figcaption className="text-xs text-taupe">{caption}</figcaption>
      <details className="text-sm">
        <summary className="tap cursor-pointer py-2 font-semibold text-rosewood">
          عرض الأرقام كجدول
        </summary>
        <table className="num w-full text-sm">
          <thead>
            <tr className="text-taupe">
              <th className="py-1 text-start font-semibold">الشهر</th>
              <th className="py-1 text-start font-semibold">الثروة المتوقعة</th>
            </tr>
          </thead>
          <tbody>
            {data
              .filter((_, i) => i % 3 === 0)
              .map((d) => (
                <tr key={d.m} className="border-t border-hairline">
                  <td className="py-1">{d.label}</td>
                  <td className="money py-1">{formatMoney(halalas(BigInt(d.h)), numerals).text}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
