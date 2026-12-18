"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { halalas, type Halalas } from "@/lib/finance-engine/money";
import { addMonthsIso, monthLabelAr } from "@/lib/format/date";
import { formatMoney, localizeDigits } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";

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
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            accessibilityLayer={false}
            data={data}
            margin={{ top: 10, right: 8, bottom: 0, left: 8 }}
          >
            <defs>
              <linearGradient id="wealthFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4A2036" stopOpacity={0.85} />
                <stop offset="100%" stopColor="#C9A66B" stopOpacity={0.25} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#E6DAC8" strokeDasharray="0" />
            <XAxis
              dataKey="label"
              reversed
              interval={5}
              tick={{ fill: "#6E6367", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              orientation="right"
              tickFormatter={compact}
              width={58}
              tick={{ fill: "#6E6367", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              domain={["auto", "auto"]}
            />
            <Tooltip
              formatter={(_v, _n, item) => [
                formatMoney(halalas(BigInt((item.payload as { h: string }).h)), numerals).text,
                "متوقّع",
              ]}
              labelStyle={{ fontFamily: "var(--font-display)", color: "#2B2326" }}
              contentStyle={{ direction: "rtl", borderRadius: 12, border: "1px solid #E6DAC8" }}
            />
            <Area
              type="monotone"
              dataKey="sar"
              stroke="#C9A66B"
              strokeWidth={2.5}
              fill="url(#wealthFill)"
              dot={false}
              activeDot={{ r: 5, fill: "#C9A66B" }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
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
